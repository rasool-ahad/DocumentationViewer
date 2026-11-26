using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Admin.Queries.Get;

public sealed record GetDocumentQuery(long Id) : IQuery<DocumentDetail>;
