using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.AddComponent;

public sealed record AddDocumentComponentCommand(long DocumentId, ComponentForm Form) : ICommand<DocumentDetail>;
