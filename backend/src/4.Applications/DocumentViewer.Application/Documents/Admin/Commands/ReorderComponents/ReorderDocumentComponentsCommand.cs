using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.ReorderComponents;

public sealed record ReorderDocumentComponentsCommand(long DocumentId, ComponentOrderForm Form) : ICommand<DocumentDetail>;
