using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.RemoveComponent;

public sealed record RemoveDocumentComponentCommand(long DocumentId, long ComponentId) : ICommand<DocumentDetail>;
