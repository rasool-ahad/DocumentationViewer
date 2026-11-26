using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Update;

public sealed record UpdateNavigationCommand(long Id, NavigationUpdateForm Form) : ICommand<NavigationItemDto>;
