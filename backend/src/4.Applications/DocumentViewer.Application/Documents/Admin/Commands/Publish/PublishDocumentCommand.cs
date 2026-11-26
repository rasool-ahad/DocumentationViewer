using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.Publish;

public sealed record PublishDocumentCommand(long Id, long ActorId) : ICommand<DocumentDetail>;
