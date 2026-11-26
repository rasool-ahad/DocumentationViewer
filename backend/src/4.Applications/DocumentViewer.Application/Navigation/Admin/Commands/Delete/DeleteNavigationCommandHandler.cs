using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Delete;

public sealed class DeleteNavigationCommandHandler(IContentRepository repository)
    : ICommandHandler<DeleteNavigationCommand, IReadOnlyList<NavigationItemDto>>
{
    public async Task<IReadOnlyList<NavigationItemDto>> Handle(DeleteNavigationCommand command, CancellationToken ct)
    {
        var items = await repository.ListNavigationAsync(ct);
        var item = NavigationRules.Require(items, command.Id);
        if (items.Any(x => x.ParentId == command.Id))
            throw new ApplicationConflictException("Remove child navigation items first.");
        repository.Remove(item);
        var index = 0;
        foreach (var sibling in items.Where(x => x.ParentId == item.ParentId && x.Id != command.Id)
                     .OrderBy(x => x.Order)) sibling.ChangeOrder(index++);
        await repository.SaveAsync(ct);
        return NavigationRules.ToList(items.Where(x => x.Id != command.Id).ToArray());
    }
}
