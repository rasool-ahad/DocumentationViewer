using System.Net.Http.Json;
using System.Text.RegularExpressions;
using DocumentViewer.Application.Rag.Ingestion;
using DocumentViewer.Domain.Documents.Enums;
using DocumentViewer.Infrastructure.Sql.Commons.Context;
using DocumentViewer.Infrastructure.Sql.Rag;
using Framework.DDD.Application.Exceptions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace DocumentViewer.Infrastructure.Rag;

public sealed class RagIngestionService(IServiceScopeFactory scopes, IHttpClientFactory clients,
    IConfiguration configuration, IHostApplicationLifetime lifetime, ILogger<RagIngestionService> logger)
    : IRagIngestionService
{
    private readonly SemaphoreSlim _gate = new(1, 1);
    private bool _running;

    public async Task<IngestionState> GetStateAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DocumentViewerIdentityDbContext>();
        var state = await db.RagConfigurations.AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct)
            ?? new RagConfiguration();
        return View(state, state.Status == "running" && !_running ? "interrupted" : state.Status);
    }

    public async Task<IngestionState> SaveSettingsAsync(IngestionSettings settings, CancellationToken ct)
    {
        Validate(settings);
        await _gate.WaitAsync(ct);
        try
        {
            if (_running) throw new ApplicationConflictException("Wait for the current ingestion run to finish.");
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<DocumentViewerIdentityDbContext>();
            var entity = await LoadAsync(db, ct);
            entity.ChunkingMethod = settings.ChunkingMethod;
            entity.ChunkSize = settings.ChunkSize;
            entity.ChunkOverlap = settings.ChunkOverlap;
            entity.EmbeddingProvider = settings.EmbeddingProvider;
            entity.EmbeddingModel = settings.EmbeddingModel.Trim();
            entity.EmbeddingBaseUrl = string.IsNullOrWhiteSpace(settings.EmbeddingBaseUrl) ? null : settings.EmbeddingBaseUrl.TrimEnd('/');
            entity.CollectionPrefix = settings.CollectionPrefix;
            await db.SaveChangesAsync(ct);
            return View(entity);
        }
        finally { _gate.Release(); }
    }

    public async Task<IngestionState> StartAsync(CancellationToken ct)
    {
        await _gate.WaitAsync(ct);
        try
        {
            if (_running) throw new ApplicationConflictException("An ingestion run is already in progress.");
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<DocumentViewerIdentityDbContext>();
            var entity = await LoadAsync(db, ct);
            Validate(Settings(entity));
            if (string.IsNullOrWhiteSpace(configuration["Qdrant:Url"]))
                throw new ApplicationBadRequestException("Set Qdrant:Url before starting ingestion.");
            if (entity.EmbeddingProvider == "openai" && string.IsNullOrWhiteSpace(OpenAiKey()))
                throw new ApplicationBadRequestException("Set OpenAI:ApiKey or OPENAI_API_KEY before starting ingestion.");
            _running = true;
            entity.Status = "running";
            entity.DocumentsProcessed = 0;
            entity.ChunksWritten = 0;
            entity.Error = null;
            entity.StartedAtUtc = DateTime.UtcNow;
            entity.FinishedAtUtc = null;
            try { await db.SaveChangesAsync(ct); }
            catch { _running = false; throw; }
            _ = Task.Run(() => RunAsync(Settings(entity), lifetime.ApplicationStopping));
            return View(entity);
        }
        finally { _gate.Release(); }
    }

    private async Task RunAsync(IngestionSettings settings, CancellationToken ct)
    {
        var collection = $"{settings.CollectionPrefix}_{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid():N}";
        try
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<DocumentViewerIdentityDbContext>();
            var documents = await db.Documents.AsNoTracking()
                .Where(x => x.Status == DocumentStatus.Published && x.PublishedSnapshot != null)
                .OrderBy(x => x.Id).Select(x => new { x.Id, x.PublishedSnapshot }).ToListAsync(ct);
            var navigation = await db.NavigationItems.AsNoTracking().ToListAsync(ct);
            var byId = navigation.ToDictionary(x => x.Id);
            var allChunks = new List<SourceChunk>();
            foreach (var document in documents)
            {
                var links = navigation.Where(x => x.DocumentId == document.Id).ToArray();
                string PathFor(long id)
                {
                    var names = new List<string>();
                    var seen = new HashSet<long>();
                    while (byId.TryGetValue(id, out var item) && seen.Add(id))
                    {
                        names.Add(item.Title);
                        if (item.ParentId is not long parent) break;
                        id = parent;
                    }
                    names.Reverse();
                    return string.Join(" / ", names);
                }
                allChunks.AddRange(DocumentChunker.Create(document.Id, document.PublishedSnapshot!,
                    settings.ChunkingMethod, settings.ChunkSize, settings.ChunkOverlap,
                    links.Select(x => PathFor(x.Id)).ToArray(), links.Select(x => x.Id).ToArray()));
            }
            if (allChunks.Count == 0)
                throw new InvalidOperationException("No published document text is available to index.");

            var qdrant = clients.CreateClient("rag-qdrant");
            var qdrantUrl = configuration["Qdrant:Url"]!.TrimEnd('/');
            var qdrantKey = configuration["Qdrant:ApiKey"];
            using var embeddings = RagEmbeddingGeneratorFactory.Create(settings, OpenAiKey());
            var first = (await embeddings.GenerateAsync(EmbedText(allChunks[0]), cancellationToken: ct)).Vector.ToArray();
            if (first.Length == 0) throw new InvalidOperationException("Embedding provider returned an empty vector.");
            await SendQdrantAsync(qdrant, HttpMethod.Put, $"{qdrantUrl}/collections/{collection}", qdrantKey,
                new { vectors = new { size = first.Length, distance = "Cosine" } }, ct);

            for (var offset = 0; offset < allChunks.Count; offset += 32)
            {
                var batch = allChunks.Skip(offset).Take(32).ToArray();
                var pending = offset == 0 ? batch.Skip(1).ToArray() : batch;
                var generated = pending.Length == 0 ? [] :
                    (await embeddings.GenerateAsync(pending.Select(EmbedText), cancellationToken: ct))
                    .Select(x => x.Vector.ToArray()).ToArray();
                if (generated.Length != pending.Length)
                    throw new InvalidOperationException("Embedding provider returned an unexpected number of vectors.");
                var points = new List<object>();
                for (var i = 0; i < batch.Length; i++)
                {
                    var chunk = batch[i];
                    var vector = offset == 0 && i == 0 ? first : generated[offset == 0 ? i - 1 : i];
                    if (vector.Length != first.Length)
                        throw new InvalidOperationException("Embedding dimensions changed during the run.");
                    points.Add(new
                    {
                        id = Guid.NewGuid().ToString(), vector,
                        payload = new
                        {
                            document_id = chunk.DocumentId, version = chunk.Version, title = chunk.Title,
                            slug = chunk.Slug, url = $"/{chunk.Slug}", description = chunk.Description,
                            heading = chunk.Heading, text = chunk.Text, chunk_index = chunk.Index,
                            component_ids = chunk.ComponentIds, navigation_paths = chunk.NavigationPaths,
                            navigation_ids = chunk.NavigationIds
                        }
                    });
                }
                await SendQdrantAsync(qdrant, HttpMethod.Put,
                    $"{qdrantUrl}/collections/{collection}/points?wait=true", qdrantKey, new { points }, ct);
                var state = await db.RagConfigurations.SingleAsync(x => x.Id == 1, ct);
                state.ChunksWritten = Math.Min(offset + batch.Length, allChunks.Count);
                state.DocumentsProcessed = allChunks.Take(offset + batch.Length)
                    .Select(x => x.DocumentId).Distinct().Count();
                await db.SaveChangesAsync(ct);
            }
            var complete = await db.RagConfigurations.SingleAsync(x => x.Id == 1, ct);
            complete.ActiveCollection = collection;
            complete.Status = "completed";
            complete.FinishedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "RAG ingestion failed");
            try
            {
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<DocumentViewerIdentityDbContext>();
                var state = await db.RagConfigurations.SingleAsync(x => x.Id == 1, CancellationToken.None);
                state.Status = "failed";
                state.Error = ex.Message[..Math.Min(ex.Message.Length, 2000)];
                state.FinishedAtUtc = DateTime.UtcNow;
                await db.SaveChangesAsync(CancellationToken.None);
            }
            catch (Exception saveError) { logger.LogError(saveError, "Could not save RAG failure status"); }
        }
        finally { _running = false; }
    }

    private static string EmbedText(SourceChunk chunk) =>
        $"{chunk.Title}\n{string.Join(" / ", chunk.NavigationPaths)}\n{chunk.Heading}\n{chunk.Text}";

    private static async Task SendQdrantAsync(HttpClient client, HttpMethod method, string url,
        string? key, object body, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(method, url) { Content = JsonContent.Create(body) };
        if (!string.IsNullOrEmpty(key)) request.Headers.Add("api-key", key);
        using var response = await client.SendAsync(request, ct);
        await RequireSuccessAsync(response, ct);
    }

    private static async Task RequireSuccessAsync(HttpResponseMessage response, CancellationToken ct)
    {
        if (response.IsSuccessStatusCode) return;
        var detail = await response.Content.ReadAsStringAsync(ct);
        throw new InvalidOperationException($"Upstream service returned {(int)response.StatusCode}: {detail[..Math.Min(detail.Length, 500)]}");
    }

    private string? OpenAiKey() => configuration["OpenAI:ApiKey"] ?? configuration["OPENAI_API_KEY"];

    private static async Task<RagConfiguration> LoadAsync(DocumentViewerIdentityDbContext db, CancellationToken ct)
    {
        var entity = await db.RagConfigurations.SingleOrDefaultAsync(x => x.Id == 1, ct);
        if (entity is not null) return entity;
        entity = new RagConfiguration();
        db.RagConfigurations.Add(entity);
        return entity;
    }

    private static IngestionSettings Settings(RagConfiguration x) => new(x.ChunkingMethod, x.ChunkSize,
        x.ChunkOverlap, x.EmbeddingProvider, x.EmbeddingModel, x.EmbeddingBaseUrl, x.CollectionPrefix);
    private static IngestionState View(RagConfiguration x, string? withStatus = null) => new(Settings(x),
        x.ActiveCollection, withStatus ?? x.Status, x.DocumentsProcessed, x.ChunksWritten, x.Error,
        x.StartedAtUtc, x.FinishedAtUtc);

    private static void Validate(IngestionSettings x)
    {
        if (x.ChunkingMethod is not ("section" or "paragraph" or "fixed") ||
            x.ChunkSize is < 200 or > 4000 || x.ChunkOverlap < 0 || x.ChunkOverlap >= x.ChunkSize ||
            x.EmbeddingProvider is not ("openai" or "ollama") ||
            string.IsNullOrWhiteSpace(x.EmbeddingModel) || x.EmbeddingModel.Length > 200 ||
            !Regex.IsMatch(x.CollectionPrefix ?? "", "^[a-z][a-z0-9_-]{1,39}$") ||
            (x.EmbeddingBaseUrl is not null &&
             (!Uri.TryCreate(x.EmbeddingBaseUrl, UriKind.Absolute, out var url) ||
              url.Scheme is not ("http" or "https"))))
            throw new ApplicationBadRequestException("Invalid ingestion settings. Use a supported method and provider, a chunk size of 200–4000, overlap below size, and a safe collection prefix.");
    }
}
