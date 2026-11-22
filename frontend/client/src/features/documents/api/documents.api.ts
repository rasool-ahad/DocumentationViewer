import { get } from "@/shared/api/http-client";
import type { DocumentData } from "@viewer/document-viewer";

export type NavigationItem = { id: number; parentId: number | null; title: string; slug: string | null; icon: string | null; externalUrl: string | null; type: "Group" | "Document" | "ExternalLink"; order: number };
export const documentsApi = {
  navigation: (signal?: AbortSignal) => get<NavigationItem[]>("documents/navigation", signal),
  detail: (slug: string, signal?: AbortSignal) => get<DocumentData>(`documents/${encodeURIComponent(slug)}`, signal)
};
