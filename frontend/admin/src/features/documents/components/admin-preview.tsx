"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, ChevronDown, ChevronRight, Eye, FileText, Menu, Search, X } from "lucide-react";
import { AuthGate } from "@/features/auth/components/auth-gate";
import { DocumentViewer } from "@viewer/document-viewer";
import { ClientThemeToggle } from "@viewer/client-theme-toggle";
import { documentsApi, type DocumentDetail, type DocumentSummary, type NavigationItem } from "../api/documents.api";

function PreviewContent({ id }: { id: number }) {
  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [navigation, setNavigation] = useState<NavigationItem[]>([]);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [closedGroups, setClosedGroups] = useState<number[]>([]);

  useEffect(() => {
    if (!Number.isSafeInteger(id) || id < 1) return;
    let active = true;
    Promise.all([documentsApi.detail(id), documentsApi.listNavigation(), documentsApi.list()])
      .then(([value, items, docs]) => {
        if (!active) return;
        setDetail(value);
        setNavigation(items);
        setDocuments(docs);
        setError(null);
      }).catch(cause => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load preview.");
      });
    return () => { active = false; };
  }, [id]);

  const current = detail?.document.id === id ? detail : null;
  const doc = current && {
    title: current.document.title,
    slug: current.document.slug,
    description: current.document.description,
    components: current.components
  };
  const visible = navigation.filter(item => item.isVisible);
  const roots = visible.filter(item => item.parentId === null).sort((a, b) => a.order - b.order);
  const children = (parentId: number) => visible.filter(item => item.parentId === parentId).sort((a, b) => a.order - b.order);
  const linked = visible.some(item => item.documentId === id);
  const matching = (item: NavigationItem) => item.title.toLocaleLowerCase().includes(search.toLocaleLowerCase());
  const toggle = (itemId: number) => setClosedGroups(items => items.includes(itemId) ? items.filter(x => x !== itemId) : [...items, itemId]);
  const renderItem = (item: NavigationItem): ReactNode => {
    if (item.type === "Group") {
      const closed = closedGroups.includes(item.id) && !search;
      return <div key={item.id} className="client-nav-group">
        <button type="button" className="client-group-button" onClick={() => toggle(item.id)} aria-expanded={!closed}>
          <BookOpen size={17} /><span>{item.title}</span><ChevronDown size={15} className={closed ? "client-chevron-closed" : ""} />
        </button>
        {!closed && <div className="client-group-children">{children(item.id).filter(child => !search || matching(child)).map(renderItem)}</div>}
      </div>;
    }
    if (item.type !== "Document" || !item.documentId) return null;
    return <Link key={item.id} href={`/preview/${item.documentId}`} className={`client-nav-link ${item.documentId === id ? "active" : ""}`} onClick={() => setMobileOpen(false)} aria-current={item.documentId === id ? "page" : undefined}>
      <FileText size={16} /><span>{item.title}</span>{item.documentId === id && <span className="client-active-dot" />}
    </Link>;
  };

  return <div className="client-shell">
    {mobileOpen && <button className="client-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    <aside className={`client-sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="client-sidebar-head"><div className="client-brand"><div className="client-brand-mark"><BookOpen size={23} /></div><span>Document<span className="client-brand-accent">Viewer</span><small>Documentation</small></span></div><button className="client-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={21} /></button></div>
      <div className="client-side-intro">Everything you need to get started and make the most of the product.</div>
      <label className="client-search"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search documentation..." aria-label="Search documents" /><kbd>⌕</kbd></label>
      <nav className="client-nav" aria-label="Preview navigation"><div className="client-nav-label">GUIDES</div>{!linked && current && <Link href={`/preview/${id}`} className="client-nav-link active"><FileText size={16} /><span>{current.document.title}</span><span className="client-active-dot" /></Link>}{search ? visible.filter(item => item.type === "Document" && matching(item)).map(renderItem) : roots.map(renderItem)}{!navigation.length && documents.filter(item => !search || item.title.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(item => <Link key={item.id} href={`/preview/${item.id}`} className={`client-nav-link ${item.id === id ? "active" : ""}`}><FileText size={16} /><span>{item.title}</span></Link>)}</nav>
      <Link href="/documents" className="client-sidebar-footer"><span className="client-footer-orbit"><ArrowLeft size={16} /></span><div><strong>Back to admin</strong><small>Edit and publish documents</small></div><ChevronRight size={16} /></Link>
    </aside>
    <div className="client-body"><header className="client-topbar"><button type="button" className="client-menu-button" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={22} /></button><div className="client-breadcrumb"><span>Guides</span><ChevronRight size={14} /><strong>{current?.document.title || "Preview"}</strong></div><span className="client-topbar-label"><Eye size={13} className="inline" /> PREVIEW</span><ClientThemeToggle /></header>
      {error || !Number.isSafeInteger(id) || id < 1 ? <div className="client-state"><h1>Preview unavailable</h1><p>{error || "Invalid document ID."}</p><Link href="/documents">Back to editor</Link></div> : doc ? <DocumentViewer document={doc} eyebrow="Admin preview" /> : <div className="client-loading"><div className="client-skeleton title" /><div className="client-skeleton wide" /><div className="client-skeleton block" /></div>}
    </div>
  </div>;
}

export function AdminPreview({ id }: { id: number }) {
  return <AuthGate requireAuth><PreviewContent id={id} /></AuthGate>;
}
