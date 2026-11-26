using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Admin.Queries.List;

public sealed class ListDocumentsQueryHandler(IContentRepository repository)
    : IQueryHandler<ListDocumentsQuery, IReadOnlyList<DocumentSummary>>
{
    public async Task<IReadOnlyList<DocumentSummary>> Handle(ListDocumentsQuery query, CancellationToken ct) =>
        (await repository.ListDocumentsAsync(ct)).Select(DocumentRules.ToSummary).ToArray();
}
