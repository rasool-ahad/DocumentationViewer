using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Create;

public sealed record CreateNavigationCommand(NavigationForm Form) : ICommand<NavigationItemDto>;
