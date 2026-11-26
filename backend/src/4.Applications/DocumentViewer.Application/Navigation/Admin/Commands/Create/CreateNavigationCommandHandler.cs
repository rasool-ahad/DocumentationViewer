using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin;
using DocumentViewer.Application.Navigation.Admin.Models;
using DocumentViewer.Domain.Navigation;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Create;

public sealed class CreateNavigationCommandHandler(IContentRepository repository)
    : ICommandHandler<CreateNavigationCommand, NavigationItemDto>
{
    public async Task<NavigationItemDto> Handle(CreateNavigationCommand command, CancellationToken ct)
    {
        var form = command.Form;
        if (form is null || !Enum.TryParse<NavigationItemType>(form.Type, true, out var type) || !Enum.IsDefined(type))
            throw new ApplicationBadRequestException("A valid navigation type is required.");
        if (type == NavigationItemType.ExternalLink) NavigationRules.EnsureExternalUrl(form.ExternalUrl);
        var items = await repository.ListNavigationAsync(ct);
        var id = await repository.NextIdAsync("navigation", ct);
        NavigationRules.ValidateParent(items, form.ParentId, id);
        if (type == NavigationItemType.Document)
            await NavigationRules.EnsureNavigableDocumentAsync(repository, form.DocumentId, ct);
        var order = items.Count(x => x.ParentId == form.ParentId);
        var item = DocumentRules.Domain(() => new NavigationItem(id, form.Title, type, order,
            form.ParentId, form.DocumentId, form.ExternalUrl, form.Slug, form.Icon));
        repository.Add(item);
        await repository.SaveAsync(ct);
        return NavigationRules.ToDto(item);
    }
}
