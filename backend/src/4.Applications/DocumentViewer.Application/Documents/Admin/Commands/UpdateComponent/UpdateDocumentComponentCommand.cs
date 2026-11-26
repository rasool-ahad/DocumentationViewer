using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.UpdateComponent;

public sealed record UpdateDocumentComponentCommand(long DocumentId, long ComponentId, ComponentForm Form)
    : ICommand<DocumentDetail>;
