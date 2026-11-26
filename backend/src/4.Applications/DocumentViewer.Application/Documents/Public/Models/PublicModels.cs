using System.Text.Json;

namespace DocumentViewer.Application.Documents.Public.Models;

public sealed record PublicNavigationItem(long Id, long? ParentId, string Title, string? Slug,
    string? Icon, string? ExternalUrl, string Type, int Order);
public sealed record PublicComponent(long Id, string Type, int Order, JsonElement Content);
public sealed record PublicDocument(string Title, string Slug, string? Description,
    int VersionNumber, IReadOnlyList<PublicComponent> Components);
