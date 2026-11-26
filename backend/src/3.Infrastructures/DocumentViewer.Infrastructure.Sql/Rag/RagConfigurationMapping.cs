using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentViewer.Infrastructure.Sql.Rag;

public sealed class RagConfigurationMapping : IEntityTypeConfiguration<RagConfiguration>
{
    public void Configure(EntityTypeBuilder<RagConfiguration> builder)
    {
        builder.ToTable("RagConfiguration");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.ChunkingMethod).HasMaxLength(30);
        builder.Property(x => x.EmbeddingProvider).HasMaxLength(30);
        builder.Property(x => x.EmbeddingModel).HasMaxLength(200);
        builder.Property(x => x.EmbeddingBaseUrl).HasMaxLength(500);
        builder.Property(x => x.CollectionPrefix).HasMaxLength(60);
        builder.Property(x => x.ActiveCollection).HasMaxLength(100);
        builder.Property(x => x.Status).HasMaxLength(20);
        builder.Property(x => x.Error).HasMaxLength(2000);
    }
}
