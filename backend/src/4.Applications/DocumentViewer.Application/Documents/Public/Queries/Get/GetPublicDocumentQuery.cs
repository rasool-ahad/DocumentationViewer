using DocumentViewer.Application.Documents.Public.Models;
using Framework.DDD.Application.Queries;

namespace DocumentViewer.Application.Documents.Public.Queries.Get;

public sealed record GetPublicDocumentQuery(string Slug) : IQuery<PublicDocument>;
