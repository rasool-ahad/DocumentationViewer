using System.Text.Json;

namespace DocumentViewer.Application.Documents.Admin.Models;

public sealed record DocumentForm(string Title, string Slug, string? Description);
public sealed record ComponentForm(string Type, JsonElement Content);
public sealed record ComponentOrderForm(IReadOnlyCollection<long> ComponentIds);
public sealed record DocumentSummary(long Id, string Title, string Slug, string? Description,
    string Status, int PublishedVersionNumber, bool HasUnpublishedChanges, int ComponentCount);
public sealed record ComponentItem(long Id, string Type, int Order, object Content);
public sealed record VersionItem(long Id, int VersionNumber, long PublishedBy, DateTime PublishedAtUtc);
public sealed record DocumentDetail(DocumentSummary Document, IReadOnlyList<ComponentItem> Components,
    IReadOnlyList<VersionItem> Versions);
