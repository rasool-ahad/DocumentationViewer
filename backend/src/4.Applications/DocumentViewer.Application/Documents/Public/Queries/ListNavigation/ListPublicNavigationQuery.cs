using DocumentViewer.Application.Documents.Public.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Public.Queries.ListNavigation;

public sealed record ListPublicNavigationQuery : IQuery<IReadOnlyList<PublicNavigationItem>>;
