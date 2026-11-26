using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Delete;

public sealed record DeleteNavigationCommand(long Id) : ICommand<IReadOnlyList<NavigationItemDto>>;
