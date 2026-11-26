using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Public.Models;
using DocumentViewer.Domain.Navigation;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Public.Queries.ListNavigation;

public sealed class ListPublicNavigationQueryHandler(IContentRepository repository)
    : IQueryHandler<ListPublicNavigationQuery, IReadOnlyList<PublicNavigationItem>>
{
    public async Task<IReadOnlyList<PublicNavigationItem>> Handle(ListPublicNavigationQuery query, CancellationToken ct)
    {
        var items = await repository.ListNavigationAsync(ct);
        var byId = items.ToDictionary(x => x.Id);
        var documents = (await repository.ListPublishedDocumentsAsync(ct)).ToDictionary(x => x.Id);
        bool Visible(NavigationItem item, HashSet<long> visited)
        {
            if (!item.IsVisible || !visited.Add(item.Id)) return false;
            if (item.Type == NavigationItemType.Document &&
                (item.DocumentId is null || !documents.ContainsKey(item.DocumentId.Value))) return false;
            return item.ParentId is null || byId.TryGetValue(item.ParentId.Value, out var parent) &&
                Visible(parent, visited);
        }

        var visible = items.Where(x => Visible(x, [])).ToArray();
        bool HasLeaf(NavigationItem item, HashSet<long> visited)
        {
            if (!visited.Add(item.Id)) return false;
            return item.Type != NavigationItemType.Group || visible
                .Where(x => x.ParentId == item.Id).Any(child => HasLeaf(child, visited));
        }
        return visible.Where(x => x.Type != NavigationItemType.Group || HasLeaf(x, []))
            .Select(x => new PublicNavigationItem(
            x.Id, x.ParentId, x.Title,
            x.Type == NavigationItemType.Document && x.DocumentId is not null
                ? x.Slug ?? documents[x.DocumentId.Value].PublishedSlug : x.Slug,
            x.Icon, x.ExternalUrl, x.Type.ToString(), x.Order)).ToArray();
    }
}
