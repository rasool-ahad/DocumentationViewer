using System.Text.Json;
using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Public.Models;
using DocumentViewer.Domain.Navigation;
using Framework.DDD.Application.Exceptions;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Public.Queries.Get;

public sealed class GetPublicDocumentQueryHandler(IContentRepository repository)
    : IQueryHandler<GetPublicDocumentQuery, PublicDocument>
{
    public async Task<PublicDocument> Handle(GetPublicDocumentQuery query, CancellationToken ct)
    {
        var items = await repository.ListNavigationAsync(ct);
        var byId = items.ToDictionary(x => x.Id);
        bool Visible(NavigationItem item, HashSet<long> visited)
        {
            if (!item.IsVisible || !visited.Add(item.Id)) return false;
            return item.ParentId is null || byId.TryGetValue(item.ParentId.Value, out var parent) &&
                Visible(parent, visited);
        }
        var documents = await repository.ListPublishedDocumentsAsync(ct);
        var match = (from item in items
                     where item.Type == NavigationItemType.Document && item.DocumentId is not null &&
                           Visible(item, [])
                     join document in documents on item.DocumentId equals document.Id
                     where (item.Slug ?? document.PublishedSlug) == query.Slug
                     select document).FirstOrDefault();
        if (match is null) throw new ApplicationNotFoundException("Document not found.");
        return JsonSerializer.Deserialize<PublicDocument>(match.PublishedSnapshot!,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
    }
}
