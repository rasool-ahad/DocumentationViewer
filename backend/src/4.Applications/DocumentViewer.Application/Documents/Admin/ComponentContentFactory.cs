using System.Text.Json;
using DocumentViewer.Application.Documents.Admin.Models;
using DocumentViewer.Domain.Documents.Content;
using DocumentViewer.Domain.Documents.Enums;
using Framework.DDD.Application.Exceptions;

namespace DocumentViewer.Application.Documents.Admin;

internal static class ComponentContentFactory
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public static (ComponentType Type, ComponentContent Content) Create(ComponentForm form)
    {
        if (form is null || !Enum.TryParse<ComponentType>(form.Type, true, out var type) ||
            !Enum.IsDefined(type) || form.Content.ValueKind != JsonValueKind.Object)
            throw new ApplicationBadRequestException("A valid component type and content are required.");

        var contentType = type switch
        {
            ComponentType.Heading => typeof(HeadingContent),
            ComponentType.Text => typeof(TextContent),
            ComponentType.Code => typeof(CodeContent),
            ComponentType.Image => typeof(ImageContent),
            ComponentType.Table => typeof(TableContent),
            ComponentType.Alert => typeof(AlertContent),
            ComponentType.Quote => typeof(QuoteContent),
            ComponentType.List => typeof(ListContent),
            ComponentType.Video => typeof(VideoContent),
            ComponentType.Link => typeof(LinkContent),
            ComponentType.Divider => typeof(DividerContent),
            ComponentType.File => typeof(FileContent),
            ComponentType.Embed => typeof(EmbedContent),
            _ => throw new ApplicationBadRequestException("Unsupported component type.")
        };
        try
        {
            var content = (ComponentContent?)form.Content.Deserialize(contentType, JsonOptions)
                ?? throw new ApplicationBadRequestException("Component content is required.");
            ValidateUrls(content);
            return (type, content);
        }
        catch (JsonException)
        {
            throw new ApplicationBadRequestException("Invalid component content for the selected type.");
        }
    }

    private static void ValidateUrls(ComponentContent content)
    {
        var url = content switch
        {
            ImageContent x => x.Url,
            VideoContent x => x.Url,
            LinkContent x => x.Url,
            FileContent x => x.Url,
            EmbedContent x => x.Url,
            _ => null
        };
        if (url is not null && !IsSafeUrl(url))
            throw new ApplicationBadRequestException("Only HTTP, HTTPS, or local relative URLs are allowed.");
    }

    public static bool IsSafeUrl(string url) =>
        url.StartsWith('/') && !url.StartsWith("//", StringComparison.Ordinal) && !url.Contains('\\') ||
        Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
        (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
}
