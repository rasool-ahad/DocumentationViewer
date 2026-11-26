using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.AddComponent;

public sealed class AddDocumentComponentCommandHandler(IContentRepository repository)
    : ICommandHandler<AddDocumentComponentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(AddDocumentComponentCommand command, CancellationToken ct)
    {
        var document = await DocumentRules.RequireAsync(repository, command.DocumentId, ct);
        var (type, content) = DocumentRules.Domain(() => ComponentContentFactory.Create(command.Form));
        var componentId = await repository.NextIdAsync("component", ct);
        DocumentRules.Domain(() => document.AddComponent(componentId, type, content));
        await repository.SaveAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
