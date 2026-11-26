using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.ReorderComponents;

public sealed class ReorderDocumentComponentsCommandHandler(IContentRepository repository)
    : ICommandHandler<ReorderDocumentComponentsCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(ReorderDocumentComponentsCommand command, CancellationToken ct)
    {
        var document = await DocumentRules.RequireAsync(repository, command.DocumentId, ct);
        DocumentRules.Domain(() => document.ReorderComponents(command.Form?.ComponentIds!));
        await repository.SaveAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
