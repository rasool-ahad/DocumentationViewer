using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Documents.Admin.Commands.Update;

public sealed class UpdateDocumentCommandHandler(IContentRepository repository)
    : ICommandHandler<UpdateDocumentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(UpdateDocumentCommand command, CancellationToken ct)
    {
        var form = command.Form ?? throw new ApplicationBadRequestException("Document information is required.");
        var document = await DocumentRules.RequireAsync(repository, command.Id, ct);
        await DocumentRules.EnsureUniqueSlugAsync(repository, form.Slug, command.Id, ct);
        DocumentRules.Domain(() => document.UpdateInformation(form.Title, form.Slug, form.Description));
        await repository.SaveAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
