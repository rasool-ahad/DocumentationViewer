using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Navigation.Admin.Queries.List;

public sealed record ListNavigationQuery : IQuery<IReadOnlyList<NavigationItemDto>>;
