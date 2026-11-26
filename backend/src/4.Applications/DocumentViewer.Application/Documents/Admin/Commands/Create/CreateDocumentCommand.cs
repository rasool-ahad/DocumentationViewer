using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.Create;

public sealed record CreateDocumentCommand(DocumentForm Form) : ICommand<DocumentDetail>;
