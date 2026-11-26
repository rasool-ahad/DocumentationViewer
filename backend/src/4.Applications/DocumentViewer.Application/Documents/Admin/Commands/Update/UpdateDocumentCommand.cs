using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.Update;

public sealed record UpdateDocumentCommand(long Id, DocumentForm Form) : ICommand<DocumentDetail>;
