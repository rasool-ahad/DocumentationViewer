using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Reorder;

public sealed class ReorderNavigationCommandHandler(IContentRepository repository)
    : ICommandHandler<ReorderNavigationCommand, IReadOnlyList<NavigationItemDto>>
{
    public async Task<IReadOnlyList<NavigationItemDto>> Handle(ReorderNavigationCommand command, CancellationToken ct)
    {
        var form = command.Form;
        if (form?.ItemIds is null) throw new ApplicationBadRequestException("Navigation order is required.");
        var items = await repository.ListNavigationAsync(ct);
        var siblings = items.Where(x => x.ParentId == form.ParentId).ToArray();
        if (form.ItemIds.Count != siblings.Length || form.ItemIds.Distinct().Count() != siblings.Length ||
            !form.ItemIds.ToHashSet().SetEquals(siblings.Select(x => x.Id)))
            throw new ApplicationBadRequestException("The order must contain every sibling exactly once.");
        var byId = siblings.ToDictionary(x => x.Id);
        var index = 0;
        foreach (var id in form.ItemIds) byId[id].ChangeOrder(index++);
        await repository.SaveAsync(ct);
        return NavigationRules.ToList(items);
    }
}
