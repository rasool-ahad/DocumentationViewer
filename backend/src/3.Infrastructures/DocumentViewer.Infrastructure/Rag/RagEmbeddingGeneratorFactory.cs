using DocumentViewer.Application.Rag.Ingestion;
using Microsoft.Extensions.AI;
using OllamaSharp;
using OpenAI;
using System.ClientModel;

namespace DocumentViewer.Infrastructure.Rag;

internal static class RagEmbeddingGeneratorFactory
{
    internal static IEmbeddingGenerator<string, Embedding<float>> Create(IngestionSettings settings, string? openAiKey)
    {
        if (settings.EmbeddingProvider == "ollama")
            return new OllamaApiClient(new Uri(settings.EmbeddingBaseUrl ?? "http://localhost:11434"),
                settings.EmbeddingModel);

        var options = new OpenAIClientOptions();
        if (settings.EmbeddingBaseUrl is not null)
            options.Endpoint = new Uri(settings.EmbeddingBaseUrl);
        var client = new OpenAIClient(new ApiKeyCredential(openAiKey
            ?? throw new InvalidOperationException("OpenAI API key is missing.")), options);
        return client.GetEmbeddingClient(settings.EmbeddingModel).AsIEmbeddingGenerator();
    }
}
