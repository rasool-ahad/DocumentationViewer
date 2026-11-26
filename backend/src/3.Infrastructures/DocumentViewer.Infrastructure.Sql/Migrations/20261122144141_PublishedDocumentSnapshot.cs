using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DocumentViewer.Infrastructure.Sql.Migrations
{
    /// <inheritdoc />
    public partial class PublishedDocumentSnapshot : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PublishedSlug",
                schema: "dbo",
                table: "Documents",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PublishedSnapshot",
                schema: "dbo",
                table: "Documents",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Documents_PublishedSlug",
                schema: "dbo",
                table: "Documents",
                column: "PublishedSlug",
                unique: true,
                filter: "[PublishedSlug] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Documents_PublishedSlug",
                schema: "dbo",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "PublishedSlug",
                schema: "dbo",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "PublishedSnapshot",
                schema: "dbo",
                table: "Documents");
        }
    }
}
