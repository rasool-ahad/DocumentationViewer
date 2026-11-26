namespace DocumentViewer.Application.Navigation.Admin.Models;

public sealed record NavigationForm(string Title, string Type, long? ParentId, long? DocumentId,
    string? ExternalUrl, string? Slug, string? Icon);
public sealed record NavigationUpdateForm(string Title, long? ParentId, string? ExternalUrl,
    string? Slug, string? Icon, bool IsVisible);
public sealed record NavigationOrderForm(long? ParentId, IReadOnlyCollection<long> ItemIds);
public sealed record NavigationItemDto(long Id, long? ParentId, long? DocumentId, string Title,
    string? Slug, string? Icon, string? ExternalUrl, string Type, int Order, bool IsVisible);
