using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Documents.Admin.Commands.UpdateComponent;

public sealed class UpdateDocumentComponentCommandHandler(IContentRepository repository)
    : ICommandHandler<UpdateDocumentComponentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(UpdateDocumentComponentCommand command, CancellationToken ct)
    {
        var document = await DocumentRules.RequireAsync(repository, command.DocumentId, ct);
        var (type, content) = DocumentRules.Domain(() => ComponentContentFactory.Create(command.Form));
        var existing = document.Components.FirstOrDefault(x => x.Id == command.ComponentId)
            ?? throw new ApplicationNotFoundException("Component not found.");
        if (existing.Type != type)
            throw new ApplicationBadRequestException("The component type cannot be changed.");
        DocumentRules.Domain(() => document.UpdateComponent(command.ComponentId, content));
        await repository.SaveAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
