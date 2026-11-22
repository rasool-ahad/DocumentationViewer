"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronDown, ChevronRight, ExternalLink, FileText, Menu, Search, X } from "lucide-react";
import { DocumentViewer, type DocumentData } from "@viewer/document-viewer";
import { ClientThemeToggle } from "@viewer/client-theme-toggle";
import { documentsApi, type NavigationItem } from "../api/documents.api";

const errorText = (cause: unknown) => cause instanceof Error ? cause.message : "Could not load the documentation.";

function Brand() {
  return <div className="client-brand"><div className="client-brand-mark"><BookOpen size={23} strokeWidth={2.3} /></div><span>Document<span className="client-brand-accent">Viewer</span><small>Documentation</small></span></div>;
}

export function DocsApp({ slug }: { slug?: string }) {
  const router = useRouter();
  const [navigation, setNavigation] = useState<NavigationItem[]>([]);
  const [documentState, setDocumentState] = useState<{ slug: string; value: DocumentData } | null>(null);
  const [navigationLoading, setNavigationLoading] = useState(true);
  const [errorState, setErrorState] = useState<{ slug: string | null; message: string } | null>(null);
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [closedGroups, setClosedGroups] = useState<number[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    documentsApi.navigation(controller.signal).then(items => {
      setNavigation(items);
      if (!slug) {
        const first = items.find(item => item.type === "Document" && item.slug);
        if (first?.slug) router.replace(`/${encodeURIComponent(first.slug)}`);
      }
    }).catch(cause => { if (!controller.signal.aborted) setErrorState({ slug: null, message: errorText(cause) }); })
      .finally(() => { if (!controller.signal.aborted) setNavigationLoading(false); });
    return () => controller.abort();
  }, [router, slug]);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    documentsApi.detail(slug, controller.signal).then(value => { setDocumentState({ slug, value }); setErrorState(null); })
      .catch(cause => { if (!controller.signal.aborted) setErrorState({ slug, message: errorText(cause) }); });
    return () => controller.abort();
  }, [slug]);

  const document = documentState && documentState.slug === slug ? documentState.value : null;
  const error = errorState && (errorState.slug === null || errorState.slug === slug) ? errorState.message : null;
  const documentLoading = Boolean(slug && !document && !error);

  const roots = useMemo(() => navigation.filter(x => x.parentId === null).sort((a, b) => a.order - b.order), [navigation]);
  const searchResults = useMemo(() => navigation.filter(x => x.type === "Document" && x.slug && x.title.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [navigation, search]);
  const children = (id: number) => navigation.filter(x => x.parentId === id).sort((a, b) => a.order - b.order);
  const toggleGroup = (id: number) => setClosedGroups(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);

  const renderItem = (item: NavigationItem): ReactNode => {
    if (item.type === "Group") {
      const closed = closedGroups.includes(item.id) && !search;
      return <div key={item.id} className="client-nav-group"><button type="button" className="client-group-button" onClick={() => toggleGroup(item.id)} aria-expanded={!closed}><BookOpen size={17} /><span>{item.title}</span><ChevronDown size={15} className={closed ? "client-chevron-closed" : ""} /></button>{!closed && <div className="client-group-children">{children(item.id).map(child => renderItem(child))}</div>}</div>;
    }
    if (item.type === "ExternalLink") {
      if (!item.externalUrl || !/^https?:\/\//i.test(item.externalUrl)) return null;
      return <a key={item.id} href={item.externalUrl} target="_blank" rel="noopener noreferrer" className="client-nav-link"><ExternalLink size={15} /><span>{item.title}</span></a>;
    }
    if (!item.slug) return null;
    return <Link key={item.id} href={`/${encodeURIComponent(item.slug)}`} onClick={() => setMobileOpen(false)} className={`client-nav-link ${item.slug === slug ? "active" : ""}`} aria-current={item.slug === slug ? "page" : undefined}><FileText size={16} /><span>{item.title}</span>{item.slug === slug && <span className="client-active-dot" />}</Link>;
  };

  return <div className="client-shell">
    {mobileOpen && <button className="client-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    <aside className={`client-sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="client-sidebar-head"><Brand /><button className="client-close" type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={21} /></button></div>
      <div className="client-side-intro">Everything you need to get started and make the most of the product.</div>
      <label className="client-search"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search documentation..." aria-label="Search documentation" /><kbd>⌕</kbd></label>
      <nav className="client-nav" aria-label="Documentation navigation"><div className="client-nav-label">GUIDES</div>{navigationLoading ? <p className="client-nav-message">Loading navigation...</p> : search ? searchResults.length ? searchResults.map(item => renderItem(item)) : <p className="client-nav-message">No matching guides.</p> : roots.map(item => renderItem(item))}</nav>
      <div className="client-sidebar-footer"><span className="client-footer-orbit">✦</span><div><strong>Need help?</strong><small>Browse the guides to find your answer.</small></div><ChevronRight size={16} /></div>
    </aside>
    <div className="client-body"><header className="client-topbar"><button type="button" className="client-menu-button" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={22} /></button><div className="client-breadcrumb"><span>Guides</span><ChevronRight size={14} /><strong>{document?.title || "Documentation"}</strong></div><span className="client-topbar-label">DOCS <span>●</span></span><ClientThemeToggle /></header>
      {error ? <div className="client-state"><div className="client-state-icon">!</div><h1>Unable to load this guide</h1><p>{error}</p><button onClick={() => window.location.reload()}>Try again</button></div> : !navigationLoading && !slug && !navigation.some(item => item.type === "Document" && item.slug) ? <div className="client-state"><h1>No guides have been published yet</h1><p>Documentation will appear here when it is ready.</p></div> : documentLoading || navigationLoading || !slug ? <div className="client-loading"><div className="client-skeleton title" /><div className="client-skeleton wide" /><div className="client-skeleton" /><div className="client-skeleton block" /></div> : document ? <DocumentViewer document={document} /> : <div className="client-state"><h1>Guide not found</h1><p>This guide does not exist or has not been published.</p><Link href="/">Back to documentation</Link></div>}
    </div>
  </div>;
}
