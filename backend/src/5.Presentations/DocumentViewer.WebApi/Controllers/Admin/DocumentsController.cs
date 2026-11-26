using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using DocumentViewer.Application.Documents.Admin.Commands.AddComponent;
using DocumentViewer.Application.Documents.Admin.Commands.Archive;
using DocumentViewer.Application.Documents.Admin.Commands.Create;
using DocumentViewer.Application.Documents.Admin.Commands.Publish;
using DocumentViewer.Application.Documents.Admin.Commands.RemoveComponent;
using DocumentViewer.Application.Documents.Admin.Commands.ReorderComponents;
using DocumentViewer.Application.Documents.Admin.Commands.Update;
using DocumentViewer.Application.Documents.Admin.Commands.UpdateComponent;
using DocumentViewer.Application.Documents.Admin.Models;
using DocumentViewer.Application.Documents.Admin.Queries.Get;
using DocumentViewer.Application.Documents.Admin.Queries.List;
using DocumentViewer.WebApi.BaseControllers.Admin;
using Framework.DDD.Application;
using Framework.DDD.Application.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace DocumentViewer.WebApi.Controllers.Admin;

public sealed class DocumentsController(ICommandQueryBus bus) : BaseAdminController
{
    [HttpGet]
    public Task<IReadOnlyList<DocumentSummary>> List(CancellationToken ct) =>
        bus.SendAsync(new ListDocumentsQuery(), ct);

    [HttpGet("{id:long}")]
    public Task<DocumentDetail> Detail(long id, CancellationToken ct) =>
        bus.SendAsync(new GetDocumentQuery(id), ct);

    [HttpPost]
    public Task<DocumentDetail> Create([FromBody] DocumentForm form, CancellationToken ct) =>
        bus.SendAsync(new CreateDocumentCommand(form), ct);

    [HttpPut("{id:long}")]
    public Task<DocumentDetail> Update(long id, [FromBody] DocumentForm form, CancellationToken ct) =>
        bus.SendAsync(new UpdateDocumentCommand(id, form), ct);

    [HttpPost("{id:long}/components")]
    public Task<DocumentDetail> AddComponent(long id, [FromBody] ComponentForm form, CancellationToken ct) =>
        bus.SendAsync(new AddDocumentComponentCommand(id, form), ct);

    [HttpPut("{id:long}/components/{componentId:long}")]
    public Task<DocumentDetail> UpdateComponent(long id, long componentId,
        [FromBody] ComponentForm form, CancellationToken ct) =>
        bus.SendAsync(new UpdateDocumentComponentCommand(id, componentId, form), ct);

    [HttpDelete("{id:long}/components/{componentId:long}")]
    public Task<DocumentDetail> RemoveComponent(long id, long componentId, CancellationToken ct) =>
        bus.SendAsync(new RemoveDocumentComponentCommand(id, componentId), ct);

    [HttpPut("{id:long}/components/order")]
    public Task<DocumentDetail> ReorderComponents(long id, [FromBody] ComponentOrderForm form, CancellationToken ct) =>
        bus.SendAsync(new ReorderDocumentComponentsCommand(id, form), ct);

    [HttpPost("{id:long}/publish")]
    public Task<DocumentDetail> Publish(long id, CancellationToken ct) =>
        bus.SendAsync(new PublishDocumentCommand(id, ActorId()), ct);

    [HttpPost("{id:long}/archive")]
    public Task<DocumentDetail> Archive(long id, CancellationToken ct) =>
        bus.SendAsync(new ArchiveDocumentCommand(id), ct);

    private long ActorId() => long.TryParse(User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var id)
        ? id : throw new ApplicationUnauthorizedException("Invalid user identity.");
}
