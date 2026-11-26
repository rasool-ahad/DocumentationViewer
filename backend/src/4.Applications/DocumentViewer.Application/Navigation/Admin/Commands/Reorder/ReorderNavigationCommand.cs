using DocumentViewer.Application.Navigation.Admin.Models;
using Framework.DDD.Application.Commands;

namespace DocumentViewer.Application.Navigation.Admin.Commands.Reorder;

public sealed record ReorderNavigationCommand(NavigationOrderForm Form) : ICommand<IReadOnlyList<NavigationItemDto>>;
