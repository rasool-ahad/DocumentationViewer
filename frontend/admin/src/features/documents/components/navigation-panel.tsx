"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, FileText, Folder, FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { documentsApi, type DocumentSummary, type NavigationForm, type NavigationItem, type NavigationType, type NavigationUpdateForm } from "../api/documents.api";

type ActionRunner = <T>(work: () => Promise<T>, onSuccess: (value: T) => void, message: string) => Promise<void>;
const blankForm: NavigationForm = { title: "", type: "Group", parentId: null, documentId: null, externalUrl: null, slug: null, icon: null };

function flatten(items: NavigationItem[]) {
  const output: { item: NavigationItem; depth: number }[] = [];
  const visited = new Set<number>();
  function visit(parentId: number | null, depth: number) {
    for (const item of items.filter(x => x.parentId === parentId).sort((a, b) => a.order - b.order)) {
      if (visited.has(item.id)) continue;
      visited.add(item.id); output.push({ item, depth }); visit(item.id, depth + 1);
    }
  }
  visit(null, 0);
  return output;
}

export function NavigationPanel({ items, documents, busy, error, onAction, onChange }: {
  items: NavigationItem[]; documents: DocumentSummary[]; busy: boolean; error: string | null;
  onAction: ActionRunner; onChange: (items: NavigationItem[]) => void;
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState<NavigationForm>(blankForm);
  const [isVisible, setIsVisible] = useState(true);
  const tree = useMemo(() => flatten(items), [items]);
  const selected = items.find(x => x.id === selectedId) ?? null;
  const groups = items.filter(x => x.type === "Group" && (dialog !== "edit" || x.id !== selectedId));
  const availableDocuments = documents.filter(x => x.status !== "Archived");

  function startCreate(type: NavigationType = "Group") {
    setForm({ ...blankForm, type, parentId: selected?.type === "Group" ? selected.id : selected?.parentId ?? null });
    setIsVisible(true); setDialog("create");
  }
  function startEdit() {
    if (!selected) return;
    setForm({ title: selected.title, type: selected.type, parentId: selected.parentId,
      documentId: selected.documentId, externalUrl: selected.externalUrl, slug: selected.slug, icon: selected.icon });
    setIsVisible(selected.isVisible); setDialog("edit");
  }
  function save(event: FormEvent) {
    event.preventDefault();
    const clean: NavigationForm = { ...form, title: form.title.trim(), slug: form.slug || null, icon: form.icon || null,
      documentId: form.type === "Document" ? form.documentId : null,
      externalUrl: form.type === "ExternalLink" ? form.externalUrl : null };
    if (dialog === "create") {
      void onAction(async () => { const created = await documentsApi.createNavigation(clean); const updated = await documentsApi.listNavigation(); return { created, updated }; },
        value => { onChange(value.updated); setSelectedId(value.created.id); setDialog(null); }, "Navigation item created.");
    } else if (selected) {
      const update: NavigationUpdateForm = { title: clean.title, parentId: clean.parentId, externalUrl: clean.externalUrl,
        slug: clean.slug, icon: clean.icon, isVisible };
      void onAction(async () => { await documentsApi.updateNavigation(selected.id, update); return documentsApi.listNavigation(); },
        value => { onChange(value); setDialog(null); }, "Navigation item saved.");
    }
  }
  function move(direction: -1 | 1) {
    if (!selected) return;
    const siblings = items.filter(x => x.parentId === selected.parentId).sort((a, b) => a.order - b.order);
    const ids = siblings.map(x => x.id);
    const index = ids.indexOf(selected.id);
    const next = index + direction;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    void onAction(() => documentsApi.reorderNavigation(selected.parentId, ids), onChange, "Navigation order updated.");
  }
  function remove() {
    if (!selected || !window.confirm(`Delete “${selected.title}” from navigation?`)) return;
    void onAction(() => documentsApi.deleteNavigation(selected.id), value => { onChange(value); setSelectedId(null); }, "Navigation item deleted.");
  }

  return <div className="grid min-h-[630px] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Navigation tree</h2><p className="mt-1 text-sm text-muted-foreground">Select an item to edit it or change its position.</p></div><Button onClick={() => startCreate()}><Plus className="size-4" /> Add item</Button></div>
      <div className="mt-5 space-y-2">{tree.length === 0 ? <div className="rounded-xl border border-dashed border-border p-10 text-center"><FolderTree className="mx-auto size-9 text-primary" /><p className="mt-3 font-medium">No navigation items yet</p><p className="mt-1 text-sm text-muted-foreground">Add a group, document link, or external link.</p></div> : tree.map(({ item, depth }) => <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${selectedId === item.id ? "border-primary/40 bg-primary/10" : "border-border hover:bg-muted"}`} style={{ paddingLeft: `${12 + Math.min(depth, 8) * 24}px` }}>
        {item.type === "Group" ? <Folder className="size-4 shrink-0 text-amber-600" /> : item.type === "Document" ? <FileText className="size-4 shrink-0 text-primary" /> : <ExternalLink className="size-4 shrink-0 text-emerald-600" />}
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</span><span className="text-xs text-muted-foreground">{item.type === "ExternalLink" ? "Link" : item.type}</span>{item.isVisible ? <Eye className="size-3.5 text-muted-foreground" /> : <EyeOff className="size-3.5 text-muted-foreground" />}
      </button>)}</div>
    </section>
    <aside className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">{!selected ? <div className="flex h-full min-h-52 flex-col items-center justify-center text-center"><FolderTree className="size-9 text-primary" /><h3 className="mt-3 font-semibold">Select an item</h3><p className="mt-1 text-sm text-muted-foreground">Manage its parent, visibility, title, and order.</p></div> : <>
      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{selected.type}</span><h3 className="mt-3 break-words text-xl font-semibold">{selected.title}</h3><p className="mt-1 text-sm text-muted-foreground">{selected.isVisible ? "Visible in navigation" : "Hidden"}</p>
      <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm"><div><dt className="text-muted-foreground">Parent</dt><dd className="font-medium">{items.find(x => x.id === selected.parentId)?.title ?? "Root"}</dd></div>{selected.type === "Document" && <div><dt className="text-muted-foreground">Document</dt><dd className="font-medium">{documents.find(x => x.id === selected.documentId)?.title ?? "Missing document"}</dd></div>}{selected.externalUrl && <div><dt className="text-muted-foreground">URL</dt><dd className="break-all font-medium">{selected.externalUrl}</dd></div>}{selected.slug && <div><dt className="text-muted-foreground">Slug</dt><dd className="font-medium">{selected.slug}</dd></div>}</dl>
      <div className="mt-6 grid grid-cols-2 gap-2"><Button variant="outline" onClick={startEdit} disabled={busy}><Pencil className="size-4" /> Edit</Button><Button variant="outline" onClick={() => startCreate("Group")} disabled={busy || selected.type !== "Group"}><Plus className="size-4" /> Child</Button><Button variant="outline" onClick={() => move(-1)} disabled={busy || !items.some(x => x.parentId === selected.parentId && x.order < selected.order)}><ArrowUp className="size-4" /> Up</Button><Button variant="outline" onClick={() => move(1)} disabled={busy || !items.some(x => x.parentId === selected.parentId && x.order > selected.order)}><ArrowDown className="size-4" /> Down</Button><Button variant="destructive" className="col-span-2" onClick={remove} disabled={busy || items.some(x => x.parentId === selected.id)}><Trash2 className="size-4" /> Delete item</Button></div>
    </>}</aside>

    <Dialog open={dialog !== null} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>{dialog === "create" ? "Add navigation item" : "Edit navigation item"}</DialogTitle><DialogDescription>Arrange documents and links into a tree of groups.</DialogDescription></DialogHeader>
      <form id="navigation-form" onSubmit={save} className="space-y-4 py-2"><div className="space-y-2"><Label htmlFor="nav-title">Title</Label><Input id="nav-title" required maxLength={200} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} /></div>
        <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="nav-type">Type</Label><select id="nav-type" disabled={dialog === "edit"} value={form.type} onChange={event => setForm({ ...form, type: event.target.value as NavigationType, documentId: null, externalUrl: null })} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="Group">Group</option><option value="Document">Document</option><option value="ExternalLink">External link</option></select></div>
          <div className="space-y-2"><Label htmlFor="nav-parent">Parent group</Label><select id="nav-parent" value={form.parentId ?? ""} onChange={event => setForm({ ...form, parentId: event.target.value ? Number(event.target.value) : null })} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Root</option>{groups.map(group => <option key={group.id} value={group.id}>{group.title}</option>)}</select></div></div>
        {form.type === "Document" && <div className="space-y-2"><Label htmlFor="nav-document">Document</Label><select id="nav-document" required disabled={dialog === "edit"} value={form.documentId ?? ""} onChange={event => setForm({ ...form, documentId: event.target.value ? Number(event.target.value) : null })} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Select a document</option>{availableDocuments.concat(documents.filter(x => x.id === form.documentId && x.status === "Archived")).map(document => <option key={document.id} value={document.id}>{document.title}</option>)}</select>{dialog === "edit" && <p className="text-xs text-muted-foreground">The linked document cannot be changed after creation.</p>}</div>}
        {form.type === "ExternalLink" && <div className="space-y-2"><Label htmlFor="nav-url">External URL</Label><Input id="nav-url" type="url" required value={form.externalUrl ?? ""} onChange={event => setForm({ ...form, externalUrl: event.target.value })} placeholder="https://example.com" /></div>}
        <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="nav-slug">Slug (optional)</Label><Input id="nav-slug" value={form.slug ?? ""} onChange={event => setForm({ ...form, slug: event.target.value })} /></div><div className="space-y-2"><Label htmlFor="nav-icon">Icon name (optional)</Label><Input id="nav-icon" value={form.icon ?? ""} onChange={event => setForm({ ...form, icon: event.target.value })} /></div></div>
        {dialog === "edit" && <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={isVisible} onChange={event => setIsVisible(event.target.checked)} /> Visible in navigation</label>}
      </form>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter><Button variant="outline" onClick={() => setDialog(null)} disabled={busy}>Cancel</Button><Button type="submit" form="navigation-form" disabled={busy}>{busy ? "Saving…" : "Save item"}</Button></DialogFooter>
    </DialogContent></Dialog>
  </div>;
}
