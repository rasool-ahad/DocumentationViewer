using DocumentViewer.Application.Documents.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Documents.Admin.Commands.Archive;

public sealed record ArchiveDocumentCommand(long Id) : ICommand<DocumentDetail>;
