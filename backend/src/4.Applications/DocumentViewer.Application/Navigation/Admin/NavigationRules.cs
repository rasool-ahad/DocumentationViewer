using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Navigation.Admin.Models;
using DocumentViewer.Domain.Documents.Enums;
using DocumentViewer.Domain.Navigation;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Navigation.Admin;

internal static class NavigationRules
{
    internal static NavigationItem Require(IReadOnlyList<NavigationItem> items, long id) =>
        items.FirstOrDefault(x => x.Id == id) ?? throw new ApplicationNotFoundException("Navigation item not found.");

    internal static NavigationItemDto ToDto(NavigationItem item) => new(item.Id, item.ParentId,
        item.DocumentId, item.Title, item.Slug, item.Icon, item.ExternalUrl, item.Type.ToString(),
        item.Order, item.IsVisible);

    internal static IReadOnlyList<NavigationItemDto> ToList(IReadOnlyList<NavigationItem> items) =>
        items.OrderBy(x => x.ParentId).ThenBy(x => x.Order).Select(ToDto).ToArray();

    internal static void ValidateParent(IReadOnlyList<NavigationItem> items, long? parentId, long itemId)
    {
        var seen = new HashSet<long> { itemId };
        while (parentId is not null)
        {
            if (!seen.Add(parentId.Value))
                throw new ApplicationBadRequestException("Navigation cannot contain a parent cycle.");
            var parent = items.FirstOrDefault(x => x.Id == parentId)
                ?? throw new ApplicationBadRequestException("Navigation parent does not exist.");
            if (parent.Type != NavigationItemType.Group)
                throw new ApplicationBadRequestException("Navigation parent must be a group.");
            parentId = parent.ParentId;
        }
    }

    internal static async Task EnsureNavigableDocumentAsync(IContentRepository repository, long? id, CancellationToken ct)
    {
        if (id is null || await repository.GetDocumentAsync(id.Value, ct) is not { } document)
            throw new ApplicationBadRequestException("The linked document does not exist.");
        if (document.Status == DocumentStatus.Archived)
            throw new ApplicationConflictException("Archived documents cannot appear in navigation.");
    }

    internal static void EnsureExternalUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url) || !Uri.TryCreate(url, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            throw new ApplicationBadRequestException("An external HTTP or HTTPS URL is required.");
    }
}
