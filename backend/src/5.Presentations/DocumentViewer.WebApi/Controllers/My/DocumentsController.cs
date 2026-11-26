using DocumentViewer.Application.Documents.Public.Models;
using DocumentViewer.Application.Documents.Public.Queries.Get;
using DocumentViewer.Application.Documents.Public.Queries.ListNavigation;
using DocumentViewer.WebApi.BaseControllers.My;
using Framework.DDD.Application;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DocumentViewer.WebApi.Controllers.My;

[AllowAnonymous]
public sealed class DocumentsController(ICommandQueryBus bus) : BaseMyController
{
    [HttpGet("navigation")]
    public Task<IReadOnlyList<PublicNavigationItem>> Navigation(CancellationToken ct) =>
        bus.SendAsync(new ListPublicNavigationQuery(), ct);

    [HttpGet("{slug}")]
    public Task<PublicDocument> Get(string slug, CancellationToken ct) =>
        bus.SendAsync(new GetPublicDocumentQuery(slug), ct);
}
