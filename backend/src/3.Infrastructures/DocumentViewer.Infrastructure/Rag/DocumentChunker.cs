using System.Text.Json;
using System.Text.RegularExpressions;
using HtmlAgilityPack;
using Markdig;

[assembly: System.Runtime.CompilerServices.InternalsVisibleTo("DocumentViewer.IntegrationTests")]

namespace DocumentViewer.Infrastructure.Rag;

internal sealed record SourceChunk(long DocumentId, int Version, string Title, string Slug,
    string? Description, string Heading, string Text, long[] ComponentIds, string[] NavigationPaths,
    long[] NavigationIds, int Index);

internal static class DocumentChunker
{
    internal static IReadOnlyList<SourceChunk> Create(long documentId, string snapshot, string method,
        int size, int overlap, string[] paths, long[] navigationIds)
    {
        using var json = JsonDocument.Parse(snapshot);
        var root = json.RootElement;
        var title = Read(root, "title");
        var slug = Read(root, "slug");
        var description = Read(root, "description");
        var version = root.GetProperty("versionNumber").GetInt32();
        var sections = new List<(string Heading, string Text, long Id)>();
        var heading = "";
        foreach (var component in root.GetProperty("components").EnumerateArray().OrderBy(x => x.GetProperty("order").GetInt32()))
        {
            var content = component.GetProperty("content");
            var type = Read(component, "type");
            if (type == "Heading")
            {
                heading = Read(content, "text");
                continue;
            }
            var text = Extract(type, content);
            if (!string.IsNullOrWhiteSpace(text))
                sections.Add((heading, Normalize(text), component.GetProperty("id").GetInt64()));
        }
        if (!string.IsNullOrWhiteSpace(description)) sections.Insert(0, ("", description, 0));
        var groups = new List<List<(string Heading, string Text, long Id)>>();
        foreach (var section in sections)
        {
            if (method != "section" || groups.Count == 0 || groups[^1][0].Heading != section.Heading)
                groups.Add([]);
            groups[^1].Add(section);
        }
        var result = new List<SourceChunk>();
        foreach (var group in groups)
        {
            var sectionText = string.Join("\n\n", group.Select(x => x.Text));
            foreach (var part in Split(sectionText, method, size, overlap))
                result.Add(new SourceChunk(documentId, version, title, slug, description,
                    group[0].Heading, part, group.Select(x => x.Id).Where(x => x != 0).Distinct().ToArray(),
                    paths, navigationIds, result.Count));
        }
        return result;
    }

    private static IEnumerable<string> Split(string text, string method, int size, int overlap)
    {
        if (method == "paragraph")
        {
            var buffer = "";
            foreach (var paragraph in Regex.Split(text, @"\n\s*\n"))
            {
                if (buffer.Length > 0 && buffer.Length + paragraph.Length + 2 > size)
                {
                    foreach (var part in Fixed(buffer, size, overlap)) yield return part;
                    buffer = "";
                }
                buffer += (buffer.Length == 0 ? "" : "\n\n") + paragraph;
            }
            if (buffer.Length > 0)
                foreach (var part in Fixed(buffer, size, overlap)) yield return part;
        }
        else
            foreach (var part in Fixed(text, size, overlap)) yield return part;
    }

    private static IEnumerable<string> Fixed(string text, int size, int overlap)
    {
        for (var start = 0; start < text.Length; start += size - overlap)
        {
            var length = Math.Min(size, text.Length - start);
            var slice = text.Substring(start, length).Trim();
            if (slice.Length > 0) yield return slice;
            if (start + length >= text.Length) break;
        }
    }

    private static string Extract(string type, JsonElement content) => type switch
    {
        "Text" => IsMarkdown(content)
            ? HtmlText(Markdown.ToHtml(Read(content, "text"))) : Read(content, "text"),
        "Code" => $"{Read(content, "language")} code:\n{Read(content, "code")}",
        "Image" => $"Image: {Read(content, "alt")} {Read(content, "caption")}",
        "Table" => TableText(content),
        "Alert" => $"{Read(content, "title")} {Read(content, "message")}",
        "Quote" => $"{Read(content, "text")} {Read(content, "author")}",
        "List" => string.Join("\n", content.GetProperty("items").EnumerateArray().Select(x => x.GetString())),
        "Link" => $"{Read(content, "text")} {Read(content, "url")}",
        "File" => $"File: {Read(content, "fileName")}",
        _ => ""
    };

    private static string TableText(JsonElement content)
    {
        var headers = content.GetProperty("headers").EnumerateArray().Select(x => x.GetString()).ToArray();
        var rows = content.GetProperty("rows").EnumerateArray().Select(row =>
            string.Join("; ", row.GetProperty("cells").EnumerateArray().Select((cell, i) =>
                $"{headers[i]}: {cell.GetString()}")));
        return string.Join("\n", rows);
    }

    private static string HtmlText(string html)
    {
        var document = new HtmlDocument();
        document.LoadHtml(html);
        foreach (var node in document.DocumentNode.SelectNodes("//script|//style")?.ToArray() ?? [])
            node.Remove();
        return HtmlEntity.DeEntitize(document.DocumentNode.InnerText);
    }

    private static string Normalize(string value) => Regex.Replace(value, @"[ \t]+", " ").Trim();
    private static bool IsMarkdown(JsonElement content) => content.TryGetProperty("format", out var format) &&
        (format.ValueKind == JsonValueKind.Number && format.GetInt32() == 2 ||
         format.ValueKind == JsonValueKind.String && format.GetString() == "Markdown");
    private static string Read(JsonElement item, string name) =>
        item.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() ?? "" : "";
}
