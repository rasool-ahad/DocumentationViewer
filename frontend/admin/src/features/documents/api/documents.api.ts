import { httpClient } from "@/shared/api/http-client";

export type DocumentStatus = "Draft" | "Published" | "Archived";
export type ComponentType = "Heading" | "Text" | "Code" | "Image" | "Table" | "Alert" |
  "Quote" | "List" | "Video" | "Link" | "Divider" | "File" | "Embed";
export type NavigationType = "Group" | "Document" | "ExternalLink";

export interface DocumentSummary {
  id: number; title: string; slug: string; description: string | null; status: DocumentStatus;
  publishedVersionNumber: number; hasUnpublishedChanges: boolean; componentCount: number;
}
export interface ComponentItem { id: number; type: ComponentType; order: number; content: Record<string, unknown>; }
export interface VersionItem { id: number; versionNumber: number; publishedBy: number; publishedAtUtc: string; }
export interface DocumentDetail { document: DocumentSummary; components: ComponentItem[]; versions: VersionItem[]; }
export interface DocumentForm { title: string; slug: string; description: string | null; }
export interface ComponentForm { type: ComponentType; content: Record<string, unknown>; }
export interface NavigationItem {
  id: number; parentId: number | null; documentId: number | null; title: string; slug: string | null;
  icon: string | null; externalUrl: string | null; type: NavigationType; order: number; isVisible: boolean;
}
export interface NavigationForm {
  title: string; type: NavigationType; parentId: number | null; documentId: number | null;
  externalUrl: string | null; slug: string | null; icon: string | null;
}
export interface NavigationUpdateForm {
  title: string; parentId: number | null; externalUrl: string | null; slug: string | null;
  icon: string | null; isVisible: boolean;
}

const root = "admin/documents";
const navigation = "admin/navigation";
const payload = <T>(data: T) => ({ data });

export const documentsApi = {
  async list() { return (await httpClient.get<DocumentSummary[]>(root)).data ?? []; },
  async detail(id: number) { return (await httpClient.get<DocumentDetail>(`${root}/${id}`)).data!; },
  async create(form: DocumentForm) { return (await httpClient.post<DocumentForm, DocumentDetail>(root, payload(form))).data!; },
  async update(id: number, form: DocumentForm) { return (await httpClient.put<DocumentForm, DocumentDetail>(`${root}/${id}`, payload(form))).data!; },
  async addComponent(id: number, form: ComponentForm) { return (await httpClient.post<ComponentForm, DocumentDetail>(`${root}/${id}/components`, payload(form))).data!; },
  async updateComponent(id: number, componentId: number, form: ComponentForm) {
    return (await httpClient.put<ComponentForm, DocumentDetail>(`${root}/${id}/components/${componentId}`, payload(form))).data!;
  },
  async removeComponent(id: number, componentId: number) {
    return (await httpClient.delete<DocumentDetail>(`${root}/${id}/components/${componentId}`)).data!;
  },
  async reorderComponents(id: number, componentIds: number[]) {
    return (await httpClient.put(`${root}/${id}/components/order`, payload({ componentIds }))).data as DocumentDetail;
  },
  async publish(id: number) { return (await httpClient.post(`${root}/${id}/publish`, payload({}))).data as DocumentDetail; },
  async archive(id: number) { return (await httpClient.post(`${root}/${id}/archive`, payload({}))).data as DocumentDetail; },
  async listNavigation() { return (await httpClient.get<NavigationItem[]>(navigation)).data ?? []; },
  async createNavigation(form: NavigationForm) {
    return (await httpClient.post<NavigationForm, NavigationItem>(navigation, payload(form))).data!;
  },
  async updateNavigation(id: number, form: NavigationUpdateForm) {
    return (await httpClient.put<NavigationUpdateForm, NavigationItem>(`${navigation}/${id}`, payload(form))).data!;
  },
  async reorderNavigation(parentId: number | null, itemIds: number[]) {
    return (await httpClient.put(`${navigation}/order`, payload({ parentId, itemIds }))).data as NavigationItem[];
  },
  async deleteNavigation(id: number) { return (await httpClient.delete<NavigationItem[]>(`${navigation}/${id}`)).data ?? []; },
};
