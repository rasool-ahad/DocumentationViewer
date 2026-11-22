"use client";

import { useState, type FormEvent } from "react";
import type { ComponentForm, ComponentItem, ComponentType } from "../api/documents.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";

type Field = { key: string; label: string; kind?: "textarea" | "checkbox" | "number" | "select"; options?: [string, string][]; hint?: string };
const fields: Record<ComponentType, Field[]> = {
  Heading: [{ key: "text", label: "Heading text" }, { key: "level", label: "Level", kind: "select", options: [1, 2, 3, 4, 5, 6].map(x => [String(x), `H${x}`]) }],
  Text: [{ key: "text", label: "Text", kind: "textarea" }, { key: "format", label: "Format", kind: "select", options: [["1", "Plain text"], ["2", "Markdown"]] }],
  Code: [{ key: "code", label: "Code", kind: "textarea" }, { key: "language", label: "Language" }, { key: "showLineNumbers", label: "Show line numbers", kind: "checkbox" }, { key: "highlightedLines", label: "Highlighted lines", hint: "Comma-separated, starting at 1" }],
  Image: [{ key: "url", label: "Image URL" }, { key: "alt", label: "Alternative text" }, { key: "caption", label: "Caption" }],
  Table: [{ key: "headers", label: "Column headers", kind: "textarea", hint: "One header per line" }, { key: "rows", label: "Rows", kind: "textarea", hint: "One row per line. Separate cells with |" }],
  Alert: [{ key: "title", label: "Title" }, { key: "message", label: "Message", kind: "textarea" }, { key: "variant", label: "Variant", kind: "select", options: [["1", "Info"], ["2", "Success"], ["3", "Warning"], ["4", "Danger"]] }],
  Quote: [{ key: "text", label: "Quote", kind: "textarea" }, { key: "author", label: "Author" }],
  List: [{ key: "isOrdered", label: "Numbered list", kind: "checkbox" }, { key: "items", label: "Items", kind: "textarea", hint: "One item per line" }],
  Video: [{ key: "url", label: "Video URL" }, { key: "provider", label: "Provider" }],
  Link: [{ key: "text", label: "Link text" }, { key: "url", label: "URL" }, { key: "openInNewTab", label: "Open in new tab", kind: "checkbox" }],
  Divider: [{ key: "style", label: "Style", hint: "Optional style name" }],
  File: [{ key: "fileName", label: "File name" }, { key: "url", label: "File URL" }, { key: "contentType", label: "Content type", hint: "For example application/pdf" }],
  Embed: [{ key: "url", label: "Embed URL" }],
};

export const componentTypes = Object.keys(fields) as ComponentType[];
type Draft = Record<string, string | boolean>;

function draftFor(type: ComponentType, content?: Record<string, unknown>): Draft {
  const draft: Draft = {};
  for (const field of fields[type]) {
    const value = content?.[field.key];
    draft[field.key] = field.kind === "checkbox" ? Boolean(value) : value == null ? "" : String(value);
  }
  if (!content) {
    if (type === "Heading") draft.level = "2";
    if (type === "Text") draft.format = "1";
    if (type === "Alert") draft.variant = "1";
  }
  if (content && type === "Code") draft.highlightedLines = ((content.highlightedLines as number[]) ?? []).join(", ");
  if (content && type === "List") draft.items = ((content.items as string[]) ?? []).join("\n");
  if (content && type === "Table") {
    draft.headers = ((content.headers as string[]) ?? []).join("\n");
    draft.rows = ((content.rows as { cells: string[] }[]) ?? []).map(row => row.cells.join(" | ")).join("\n");
  }
  return draft;
}

function toContent(type: ComponentType, draft: Draft): Record<string, unknown> {
  const text = (key: string) => String(draft[key] ?? "").trim();
  const optional = (key: string) => text(key) || null;
  switch (type) {
    case "Heading": return { text: text("text"), level: Number(draft.level) };
    case "Text": return { text: text("text"), format: Number(draft.format) };
    case "Code": return { code: String(draft.code ?? ""), language: text("language"), showLineNumbers: Boolean(draft.showLineNumbers), highlightedLines: text("highlightedLines") ? text("highlightedLines").split(",").map(x => Number(x.trim())) : [] };
    case "Image": return { url: text("url"), alt: text("alt"), caption: optional("caption") };
    case "Table": return { headers: text("headers").split("\n").map(x => x.trim()), rows: text("rows") ? text("rows").split("\n").map(x => ({ cells: x.split("|").map(cell => cell.trim()) })) : [] };
    case "Alert": return { title: optional("title"), message: text("message"), variant: Number(draft.variant) };
    case "Quote": return { text: text("text"), author: optional("author") };
    case "List": return { isOrdered: Boolean(draft.isOrdered), items: text("items").split("\n").map(x => x.trim()) };
    case "Video": return { url: text("url"), provider: text("provider") };
    case "Link": return { text: text("text"), url: text("url"), openInNewTab: Boolean(draft.openInNewTab) };
    case "Divider": return { style: optional("style") };
    case "File": return { fileName: text("fileName"), url: text("url"), contentType: text("contentType") };
    case "Embed": return { url: text("url") };
  }
}

export function ComponentEditor({ open, item, busy, error, onClose, onSave }: {
  open: boolean; item: ComponentItem | null; busy: boolean; error: string | null;
  onClose: () => void; onSave: (form: ComponentForm) => Promise<void>;
}) {
  const [type, setType] = useState<ComponentType>(item?.type ?? "Heading");
  const [draft, setDraft] = useState<Draft>(() => draftFor(item?.type ?? "Heading", item?.content));
  const save = (event: FormEvent) => {
    event.preventDefault();
    void onSave({ type, content: toContent(type, draft) });
  };
  return <Dialog open={open} onOpenChange={value => { if (!value && !busy) onClose(); }}>
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle>{item ? `Edit ${item.type} component` : "Add a component"}</DialogTitle><DialogDescription>Choose a content type and fill in its fields. Changes are saved to the current document.</DialogDescription></DialogHeader>
      <form id="component-form" onSubmit={save} className="space-y-4 py-2">
        <div className="space-y-2"><Label htmlFor="component-type">Component type</Label><select id="component-type" disabled={Boolean(item)} value={type} onChange={event => { const next = event.target.value as ComponentType; setType(next); setDraft(draftFor(next)); }} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">{componentTypes.map(value => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="grid gap-4 sm:grid-cols-2">{fields[type].map(field => <div key={field.key} className={`space-y-2 ${field.kind === "textarea" ? "sm:col-span-2" : ""}`}>
          {field.kind === "checkbox" ? <label className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm font-medium"><input type="checkbox" checked={Boolean(draft[field.key])} onChange={event => setDraft({ ...draft, [field.key]: event.target.checked })} />{field.label}</label> : <><Label htmlFor={`component-${field.key}`}>{field.label}</Label>
            {field.kind === "textarea" ? <textarea id={`component-${field.key}`} value={String(draft[field.key] ?? "")} onChange={event => setDraft({ ...draft, [field.key]: event.target.value })} rows={field.key === "code" ? 9 : 4} className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /> : field.kind === "select" ? <select id={`component-${field.key}`} value={String(draft[field.key] ?? "")} onChange={event => setDraft({ ...draft, [field.key]: event.target.value })} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">{field.options?.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select> : <Input id={`component-${field.key}`} value={String(draft[field.key] ?? "")} onChange={event => setDraft({ ...draft, [field.key]: event.target.value })} className="h-10" />}</>}
          {field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
        </div>)}</div>
      </form>
      {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <DialogFooter><Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" form="component-form" disabled={busy}>{busy ? "Saving…" : item ? "Save component" : "Add component"}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
