import { DocsApp } from "@/features/documents/components/docs-app";
export default async function DocumentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <DocsApp slug={slug} />;
}
