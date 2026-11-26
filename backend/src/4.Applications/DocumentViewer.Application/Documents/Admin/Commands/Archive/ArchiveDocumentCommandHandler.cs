using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.Archive;

public sealed class ArchiveDocumentCommandHandler(IContentRepository repository)
    : ICommandHandler<ArchiveDocumentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(ArchiveDocumentCommand command, CancellationToken ct)
    {
        await using var transaction = await repository.BeginTransactionAsync(ct);
        var document = await DocumentRules.RequireAsync(repository, command.Id, ct);
        document.Archive();
        foreach (var item in await repository.ListNavigationAsync(ct))
            if (item.DocumentId == command.Id && item.IsVisible) item.SetVisibility(false);
        await repository.SaveAsync(ct);
        await transaction.CommitAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
