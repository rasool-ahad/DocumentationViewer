namespace DocumentViewer.Infrastructure.Sql.Rag;

public sealed class RagConfiguration
{
    public int Id { get; set; } = 1;
    public string ChunkingMethod { get; set; } = "section";
    public int ChunkSize { get; set; } = 1000;
    public int ChunkOverlap { get; set; } = 150;
    public string EmbeddingProvider { get; set; } = "openai";
    public string EmbeddingModel { get; set; } = "text-embedding-3-small";
    public string? EmbeddingBaseUrl { get; set; }
    public string CollectionPrefix { get; set; } = "documents";
    public string? ActiveCollection { get; set; }
    public string Status { get; set; } = "idle";
    public int DocumentsProcessed { get; set; }
    public int ChunksWritten { get; set; }
    public string? Error { get; set; }
    public DateTime? StartedAtUtc { get; set; }
    public DateTime? FinishedAtUtc { get; set; }
}
