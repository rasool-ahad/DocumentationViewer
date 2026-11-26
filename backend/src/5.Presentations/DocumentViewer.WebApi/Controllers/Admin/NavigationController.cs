using DocumentViewer.Application.Navigation.Admin.Commands.Create;
using DocumentViewer.Application.Navigation.Admin.Commands.Delete;
using DocumentViewer.Application.Navigation.Admin.Commands.Reorder;
using DocumentViewer.Application.Navigation.Admin.Commands.Update;
using DocumentViewer.Application.Navigation.Admin.Models;
using DocumentViewer.Application.Navigation.Admin.Queries.List;
using DocumentViewer.WebApi.BaseControllers.Admin;
using Framework.DDD.Application;
using Microsoft.AspNetCore.Mvc;

namespace DocumentViewer.WebApi.Controllers.Admin;

public sealed class NavigationController(ICommandQueryBus bus) : BaseAdminController
{
    [HttpGet]
    public Task<IReadOnlyList<NavigationItemDto>> List(CancellationToken ct) =>
        bus.SendAsync(new ListNavigationQuery(), ct);

    [HttpPost]
    public Task<NavigationItemDto> Create([FromBody] NavigationForm form, CancellationToken ct) =>
        bus.SendAsync(new CreateNavigationCommand(form), ct);

    [HttpPut("{id:long}")]
    public Task<NavigationItemDto> Update(long id, [FromBody] NavigationUpdateForm form, CancellationToken ct) =>
        bus.SendAsync(new UpdateNavigationCommand(id, form), ct);

    [HttpPut("order")]
    public Task<IReadOnlyList<NavigationItemDto>> Reorder([FromBody] NavigationOrderForm form, CancellationToken ct) =>
        bus.SendAsync(new ReorderNavigationCommand(form), ct);

    [HttpDelete("{id:long}")]
    public Task<IReadOnlyList<NavigationItemDto>> Delete(long id, CancellationToken ct) =>
        bus.SendAsync(new DeleteNavigationCommand(id), ct);
}
