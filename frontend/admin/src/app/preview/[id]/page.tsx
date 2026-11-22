import { AdminPreview } from "@/features/documents/components/admin-preview";
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminPreview id={Number(id)} />;
}
