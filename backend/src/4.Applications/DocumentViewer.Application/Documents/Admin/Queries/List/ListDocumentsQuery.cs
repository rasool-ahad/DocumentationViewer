using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Admin.Queries.List;

public sealed record ListDocumentsQuery : IQuery<IReadOnlyList<DocumentSummary>>;
