using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using DocumentViewer.Domain.Documents;
using Framework.DDD.Application.Exceptions;
using Framework.DDD.Domain.Exceptions;

namespace DocumentViewer.Application.Documents.Admin;

internal static class DocumentRules
{
    internal static async Task<Document> RequireAsync(IContentRepository repository, long id, CancellationToken ct) =>
        await repository.GetDocumentAsync(id, ct) ?? throw new ApplicationNotFoundException("Document not found.");

    internal static async Task EnsureUniqueSlugAsync(IContentRepository repository, string slug, long? excludingId,
        CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(slug) && await repository.SlugExistsAsync(slug, excludingId, ct))
            throw new ApplicationConflictException("A document with this slug already exists.");
    }

    internal static DocumentSummary ToSummary(Document document) => new(document.Id, document.Title,
        document.Slug, document.Description, document.Status.ToString(), document.PublishedVersionNumber,
        document.HasUnpublishedChanges, document.Components.Count);

    internal static async Task<DocumentDetail> ToDetailAsync(IContentRepository repository, Document document,
        CancellationToken ct)
    {
        var versions = await repository.ListVersionsAsync(document.Id, ct);
        return new DocumentDetail(ToSummary(document),
            document.Components.OrderBy(x => x.Order)
                .Select(x => new ComponentItem(x.Id, x.Type.ToString(), x.Order, x.Content)).ToArray(),
            versions.OrderByDescending(x => x.VersionNumber)
                .Select(x => new VersionItem(x.Id, x.VersionNumber, x.PublishedBy, x.PublishedAtUtc)).ToArray());
    }

    internal static T Domain<T>(Func<T> action)
    {
        try { return action(); }
        catch (DomainException ex) { throw new ApplicationBadRequestException(ex.Message); }
    }

    internal static void Domain(Action action) => Domain(() => { action(); return true; });
}
