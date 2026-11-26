using DocumentViewer.Application.ContentManagement;
using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Admin.Queries.Get;

public sealed class GetDocumentQueryHandler(IContentRepository repository)
    : IQueryHandler<GetDocumentQuery, DocumentDetail>
{
    public async Task<DocumentDetail> Handle(GetDocumentQuery query, CancellationToken ct) =>
        await DocumentRules.ToDetailAsync(repository, await DocumentRules.RequireAsync(repository, query.Id, ct), ct);
}
