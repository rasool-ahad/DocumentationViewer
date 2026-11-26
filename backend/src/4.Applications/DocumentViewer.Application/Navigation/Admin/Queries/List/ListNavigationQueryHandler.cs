using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Navigation.Admin.Queries.List;

public sealed class ListNavigationQueryHandler(IContentRepository repository)
    : IQueryHandler<ListNavigationQuery, IReadOnlyList<NavigationItemDto>>
{
    public async Task<IReadOnlyList<NavigationItemDto>> Handle(ListNavigationQuery query, CancellationToken ct) =>
        NavigationRules.ToList(await repository.ListNavigationAsync(ct));
}
