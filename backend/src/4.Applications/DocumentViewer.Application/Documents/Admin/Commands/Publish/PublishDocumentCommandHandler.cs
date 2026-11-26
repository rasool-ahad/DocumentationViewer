using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using DocumentViewer.Domain.Documents;
using DocumentViewer.Application.Documents.Public;
using Framework.DDD.Application.Commands;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Documents.Admin.Commands.Publish;

public sealed class PublishDocumentCommandHandler(IContentRepository repository)
    : ICommandHandler<PublishDocumentCommand, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(PublishDocumentCommand command, CancellationToken ct)
    {
        await using var transaction = await repository.BeginTransactionAsync(ct);
        var document = await DocumentRules.RequireAsync(repository, command.Id, ct);
        if (!document.HasUnpublishedChanges)
            throw new ApplicationConflictException("The document has no unpublished changes.");
        var number = DocumentRules.Domain(document.GetNextVersionNumber);
        var versionId = await repository.NextIdAsync("version", ct);
        var version = DocumentRules.Domain(() => new DocumentVersion(versionId, command.Id, number,
            command.ActorId, DateTime.UtcNow));
        var snapshot = PublishedSnapshotFactory.Create(document, number);
        DocumentRules.Domain(() => document.MarkAsPublished(number, snapshot));
        repository.Add(version);
        await repository.SaveAsync(ct);
        await transaction.CommitAsync(ct);
        return await DocumentRules.ToDetailAsync(repository, document, ct);
    }
}
