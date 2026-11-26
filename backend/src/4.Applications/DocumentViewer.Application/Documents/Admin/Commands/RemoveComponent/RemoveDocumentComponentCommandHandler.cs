using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.RemoveComponent;

public sealed class RemoveDocumentComponentCommandHandler(IContentRepository repository)
    : ICommandHandler<RemoveDocumentComponentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(RemoveDocumentComponentCommand command, CancellationToken ct)
    {
        var document = await DocumentRules.RequireAsync(repository, command.DocumentId, ct);
        DocumentRules.Domain(() => document.RemoveComponent(command.ComponentId));
        await repository.SaveAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
