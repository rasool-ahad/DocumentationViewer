"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, BookOpen, FileText, FolderTree, Plus, RefreshCw, Search, Send, Trash2, Archive, Pencil, Eye } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { ComponentEditor } from "./component-editor";
import { NavigationPanel } from "./navigation-panel";
import { ComponentPreview } from "./component-preview";
import { documentsApi, type ComponentForm, type ComponentItem, type DocumentDetail, type DocumentForm, type DocumentSummary, type NavigationItem } from "../api/documents.api";

const emptyForm: DocumentForm = { title: "", slug: "", description: null };
const messageOf = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

export function DocumentsPage() {
  const [tab, setTab] = useState<"documents" | "navigation">("documents");
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [navigation, setNavigation] = useState<NavigationItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [documentDialog, setDocumentDialog] = useState<"create" | "edit" | null>(null);
  const [documentForm, setDocumentForm] = useState<DocumentForm>(emptyForm);
  const [componentOpen, setComponentOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentItem | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([documentsApi.list(), documentsApi.listNavigation()]).then(([docs, items]) => {
      if (!active) return;
      setDocuments(docs);
      setNavigation(items);
      setSelectedId(docs[0]?.id ?? null);
    }).catch(cause => { if (active) setError(messageOf(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (selectedId === null) return;
    let active = true;
    documentsApi.detail(selectedId).then(value => { if (active) setDetail(value); })
      .catch(cause => { if (active) setError(messageOf(cause)); });
    return () => { active = false; };
  }, [selectedId]);

  const filtered = useMemo(() => documents.filter(doc =>
    `${doc.title} ${doc.slug}`.toLowerCase().includes(search.trim().toLowerCase())), [documents, search]);
  const current = detail?.document;
  const editable = current?.status !== "Archived";

  function syncDocument(value: DocumentDetail) {
    setDetail(value);
    setSelectedId(value.document.id);
    setDocuments(previous => {
      const next = previous.filter(doc => doc.id !== value.document.id).concat(value.document);
      return next.sort((a, b) => a.title.localeCompare(b.title));
    });
  }

  async function act<T>(work: () => Promise<T>, onSuccess: (value: T) => void, success: string) {
    setBusy(true); setError(null); setNotice(null);
    try { const value = await work(); onSuccess(value); setNotice(success); }
    catch (cause) { setError(messageOf(cause)); }
    finally { setBusy(false); }
  }

  function startCreate() { setDocumentForm(emptyForm); setError(null); setDocumentDialog("create"); }
  function startEdit() {
    if (!current) return;
    setDocumentForm({ title: current.title, slug: current.slug, description: current.description });
    setError(null); setDocumentDialog("edit");
  }
  function saveDocument(event: FormEvent) {
    event.preventDefault();
    void act(() => documentDialog === "create" ? documentsApi.create(documentForm) : documentsApi.update(selectedId!, documentForm),
      value => { syncDocument(value); setDocumentDialog(null); }, documentDialog === "create" ? "Document created." : "Document saved.");
  }
  function saveComponent(form: ComponentForm) {
    if (selectedId === null) return Promise.resolve();
    return act(() => editingComponent ? documentsApi.updateComponent(selectedId, editingComponent.id, form) : documentsApi.addComponent(selectedId, form),
      value => { syncDocument(value); setComponentOpen(false); setEditingComponent(null); }, editingComponent ? "Component saved." : "Component added.");
  }
  function moveComponent(index: number, direction: -1 | 1) {
    if (!detail || selectedId === null) return;
    const ids = detail.components.map(item => item.id);
    const next = index + direction;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    void act(() => documentsApi.reorderComponents(selectedId, ids), syncDocument, "Component order updated.");
  }
  function removeComponent(componentId: number) {
    if (selectedId === null || !window.confirm("Remove this component?")) return;
    void act(() => documentsApi.removeComponent(selectedId, componentId), syncDocument, "Component removed.");
  }
  function publish() {
    if (selectedId === null || !window.confirm("Publish the current document content?")) return;
    void act(() => documentsApi.publish(selectedId), syncDocument, "Document published.");
  }
  function archive() {
    if (selectedId === null || !window.confirm("Archive this document? It can no longer be edited or published.")) return;
    void act(() => documentsApi.archive(selectedId), value => {
      syncDocument(value);
      void documentsApi.listNavigation().then(setNavigation).catch(cause => setError(messageOf(cause)));
    }, "Document archived.");
  }
  function refresh() {
    setLoading(true); setError(null);
    Promise.all([documentsApi.list(), documentsApi.listNavigation(), selectedId ? documentsApi.detail(selectedId) : Promise.resolve(null)])
      .then(([docs, items, value]) => { setDocuments(docs); setNavigation(items); if (value) setDetail(value); })
      .catch(cause => setError(messageOf(cause))).finally(() => setLoading(false));
  }

  return <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Content workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Documents</h1><p className="mt-2 text-sm text-muted-foreground">Build pages, publish updates, and arrange the navigation tree.</p></div>
      <Button variant="outline" onClick={refresh} disabled={loading || busy} aria-label="Refresh content"><RefreshCw className="size-4" /> Refresh</Button>
    </header>
    <div className="flex flex-wrap gap-2 border-b border-border pb-3">
      <Button variant={tab === "documents" ? "default" : "ghost"} onClick={() => setTab("documents")}><BookOpen className="size-4" /> Documents</Button>
      <Button variant={tab === "navigation" ? "default" : "ghost"} onClick={() => setTab("navigation")}><FolderTree className="size-4" /> Navigation</Button>
      <span className="ml-auto self-center text-sm text-muted-foreground">{documents.length} documents · {navigation.length} navigation items</span>
    </div>
    {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{notice}</div>}
    {error && <div role="alert" className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}

    {tab === "documents" ? <div className="grid min-h-[650px] gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Library</h2><Button size="sm" onClick={startCreate}><Plus className="size-4" /> New</Button></div>
        <div className="relative mt-4"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search documents" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search documents" className="pl-9" /></div>
        <div className="mt-4 space-y-1">{loading ? <p className="p-3 text-sm text-muted-foreground">Loading content…</p> : filtered.length === 0 ? <p className="p-3 text-sm text-muted-foreground">No documents found. Create one to begin.</p> : filtered.map(doc => <button key={doc.id} type="button" onClick={() => { setSelectedId(doc.id); setError(null); }} className={`w-full rounded-xl border px-3 py-3 text-left transition-colors ${selectedId === doc.id ? "border-primary/30 bg-primary/10" : "border-transparent hover:bg-muted"}`}>
          <span className="flex items-center gap-2"><FileText className="size-4 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate text-sm font-semibold">{doc.title}</span></span>
          <span className="mt-1.5 block truncate pl-6 text-xs text-muted-foreground">/{doc.slug} · {doc.componentCount} components</span>
          <span className="mt-1.5 block pl-6 text-xs text-muted-foreground">{doc.status}{doc.hasUnpublishedChanges && doc.status === "Published" ? " · unpublished changes" : ""}</span>
        </button>)}</div>
      </aside>

      <section className="min-w-0 space-y-5">{selectedId === null ? <EmptyState onCreate={startCreate} /> : !detail || detail.document.id !== selectedId ? <div className="rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">Loading document…</div> : <>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{current?.status}</span><h2 className="mt-3 text-2xl font-semibold tracking-tight">{current?.title}</h2><p className="mt-1 text-sm text-muted-foreground">/{current?.slug}</p>{current?.description && <p className="mt-3 text-sm leading-6 text-muted-foreground">{current.description}</p>}</div>
            <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><a href={`/preview/${selectedId}`} target="_blank" rel="noopener noreferrer"><Eye className="size-4" /> Preview</a></Button>{editable && <Button variant="outline" onClick={startEdit} disabled={busy}><Pencil className="size-4" /> Details</Button>}{editable && <Button onClick={publish} disabled={busy || !detail.components.length || !current?.hasUnpublishedChanges}><Send className="size-4" /> Publish</Button>}{editable && <Button variant="outline" onClick={archive} disabled={busy}><Archive className="size-4" /> Archive</Button>}</div></div>
          <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-4 text-sm text-muted-foreground"><span>Published version: <strong className="text-foreground">{current?.publishedVersionNumber || "None"}</strong></span><span>·</span><span>{current?.hasUnpublishedChanges ? "Has unpublished changes" : "Up to date"}</span></div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold">Components</h3><p className="text-sm text-muted-foreground">Content appears in this order in the document.</p></div>{editable && <Button onClick={() => { setEditingComponent(null); setError(null); setComponentOpen(true); }} disabled={busy}><Plus className="size-4" /> Add component</Button>}</div>
          <div className="mt-5 space-y-3">{detail.components.length === 0 ? <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No components yet. Add one to start writing.</div> : detail.components.map((item, index) => <div key={item.id} className="rounded-xl border border-border bg-background p-4">
            <div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{item.type}</span><span className="text-xs text-muted-foreground">Position {index + 1}</span><div className="ml-auto flex gap-1">{editable && <><Button variant="ghost" size="icon-sm" title="Move up" aria-label="Move component up" disabled={busy || index === 0} onClick={() => moveComponent(index, -1)}><ArrowUp className="size-4" /></Button><Button variant="ghost" size="icon-sm" title="Move down" aria-label="Move component down" disabled={busy || index === detail.components.length - 1} onClick={() => moveComponent(index, 1)}><ArrowDown className="size-4" /></Button><Button variant="ghost" size="icon-sm" title="Edit" aria-label="Edit component" disabled={busy} onClick={() => { setEditingComponent(item); setError(null); setComponentOpen(true); }}><Pencil className="size-4" /></Button><Button variant="ghost" size="icon-sm" title="Remove" aria-label="Remove component" disabled={busy} onClick={() => removeComponent(item.id)}><Trash2 className="size-4" /></Button></>}</div></div>
            <div className="mt-3 border-t border-border pt-3"><ComponentPreview item={item} /></div>
          </div>)}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"><h3 className="font-semibold">Publication history</h3><p className="mt-1 text-sm text-muted-foreground">Version metadata only; older content is not stored.</p><div className="mt-4 space-y-2">{detail.versions.length === 0 ? <p className="text-sm text-muted-foreground">This document has not been published.</p> : detail.versions.map(version => <div key={version.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"><span className="font-medium">Version {version.versionNumber}</span><span className="text-muted-foreground">{new Date(version.publishedAtUtc).toLocaleString()} · Admin #{version.publishedBy}</span></div>)}</div></div>
      </>}</section>
    </div> : <NavigationPanel items={navigation} documents={documents} busy={busy} error={error} onAction={act} onChange={setNavigation} />}

    <Dialog open={documentDialog !== null} onOpenChange={open => { if (!open && !busy) setDocumentDialog(null); }}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{documentDialog === "create" ? "New document" : "Edit document"}</DialogTitle><DialogDescription>Set a title and a lowercase URL slug for the document.</DialogDescription></DialogHeader>
      <form id="document-form" onSubmit={saveDocument} className="space-y-4 py-2"><div className="space-y-2"><Label htmlFor="doc-title">Title</Label><Input id="doc-title" required maxLength={200} value={documentForm.title} onChange={event => setDocumentForm({ ...documentForm, title: event.target.value })} /></div><div className="space-y-2"><Label htmlFor="doc-slug">Slug</Label><Input id="doc-slug" required maxLength={200} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={documentForm.slug} onChange={event => setDocumentForm({ ...documentForm, slug: event.target.value })} placeholder="getting-started" /></div><div className="space-y-2"><Label htmlFor="doc-description">Description</Label><textarea id="doc-description" rows={3} value={documentForm.description ?? ""} onChange={event => setDocumentForm({ ...documentForm, description: event.target.value || null })} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" /></div></form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter><Button variant="outline" onClick={() => setDocumentDialog(null)} disabled={busy}>Cancel</Button><Button type="submit" form="document-form" disabled={busy}>{busy ? "Saving…" : "Save document"}</Button></DialogFooter></DialogContent></Dialog>
    {componentOpen && <ComponentEditor open={componentOpen} item={editingComponent} busy={busy} error={error} onClose={() => setComponentOpen(false)} onSave={saveComponent} />}
  </main>;
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return <div className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center"><FileText className="size-10 text-primary" /><h2 className="mt-4 text-xl font-semibold">Start your document library</h2><p className="mt-2 max-w-md text-sm text-muted-foreground">Create a document, add components, then publish it and place it in navigation.</p><Button className="mt-5" onClick={onCreate}><Plus className="size-4" /> Create document</Button></div>;
}
