using System.Text.Json;
using DocumentViewer.Domain.Documents;

namespace DocumentViewer.Application.Documents.Public;

public static class PublishedSnapshotFactory
{
    public static string Create(Document document, int versionNumber) => JsonSerializer.Serialize(new
    {
        document.Title, document.Slug, document.Description,
        VersionNumber = versionNumber,
        Components = document.Components.OrderBy(x => x.Order).Select(x => new
        {
            x.Id, Type = x.Type.ToString(), x.Order, Content = (object)x.Content
        }).ToArray()
    }, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
}
