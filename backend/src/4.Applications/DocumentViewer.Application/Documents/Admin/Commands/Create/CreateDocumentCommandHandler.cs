using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using DocumentViewer.Domain.Documents;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Documents.Admin.Commands.Create;

public sealed class CreateDocumentCommandHandler(IContentRepository repository)
    : ICommandHandler<CreateDocumentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(CreateDocumentCommand command, CancellationToken ct)
    {
        var form = command.Form ?? throw new ApplicationBadRequestException("Document information is required.");
        await DocumentRules.EnsureUniqueSlugAsync(repository, form.Slug, null, ct);
        var id = await repository.NextIdAsync("document", ct);
        var document = DocumentRules.Domain(() => new Document(id, form.Title, form.Slug, form.Description));
        repository.Add(document);
        await repository.SaveAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
