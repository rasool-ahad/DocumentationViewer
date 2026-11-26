using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin;
using DocumentViewer.Application.Navigation.Admin.Models;
using DocumentViewer.Domain.Navigation;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Update;

public sealed class UpdateNavigationCommandHandler(IContentRepository repository)
    : ICommandHandler<UpdateNavigationCommand, NavigationItemDto>
{
    public async Task<NavigationItemDto> Handle(UpdateNavigationCommand command, CancellationToken ct)
    {
        var form = command.Form ?? throw new ApplicationBadRequestException("Navigation information is required.");
        var items = await repository.ListNavigationAsync(ct);
        var item = NavigationRules.Require(items, command.Id);
        NavigationRules.ValidateParent(items, form.ParentId, command.Id);
        if (form.IsVisible && item.Type == NavigationItemType.Document)
            await NavigationRules.EnsureNavigableDocumentAsync(repository, item.DocumentId, ct);
        if (item.Type == NavigationItemType.ExternalLink) NavigationRules.EnsureExternalUrl(form.ExternalUrl);
        else if (form.ExternalUrl is not null)
            throw new ApplicationBadRequestException("Only external links can have an external URL.");

        var oldParentId = item.ParentId;
        DocumentRules.Domain(() =>
        {
            item.UpdateTitle(form.Title);
            item.UpdateDisplay(form.Slug, form.Icon);
            if (item.Type == NavigationItemType.ExternalLink) item.UpdateExternalUrl(form.ExternalUrl!);
            if (item.ParentId != form.ParentId) item.ChangeParent(form.ParentId);
            item.SetVisibility(form.IsVisible);
        });
        if (oldParentId != form.ParentId)
        {
            item.ChangeOrder(items.Count(x => x.ParentId == form.ParentId && x.Id != command.Id));
            var index = 0;
            foreach (var sibling in items.Where(x => x.ParentId == oldParentId && x.Id != command.Id)
                         .OrderBy(x => x.Order)) sibling.ChangeOrder(index++);
        }
        await repository.SaveAsync(ct);
        return NavigationRules.ToDto(item);
    }
}
