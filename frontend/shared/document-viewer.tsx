import type { ReactNode } from "react";

export type ComponentItem = { id: number; type: string; order: number; content: Record<string, unknown> };
export type DocumentData = { title: string; slug: string; description?: string | null; versionNumber?: number; components: ComponentItem[] };

const str = (value: unknown) => typeof value === "string" ? value : "";
const safeUrl = (value: unknown) => {
  const url = str(value).trim();
  return url.startsWith("/") && !url.startsWith("//") && !url.includes("\\") || /^https?:\/\//i.test(url) ? url : "#";
};

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return <>{parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(part);
    if (link) return <a key={index} href={safeUrl(link[2])} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
    return part;
  })}</>;
}

function Component({ item }: { item: ComponentItem }) {
  const c = item.content ?? {};
  switch (item.type) {
    case "Heading": {
      const level = Math.min(6, Math.max(2, Number(c.level) || 2));
      const Tag = `h${level}` as "h2";
      return <Tag id={`section-${item.id}`} className="dv-heading">{str(c.text)}</Tag>;
    }
    case "Text": {
      const lines = str(c.text).split(/\n\s*\n/);
      return <div className="dv-text">{lines.map((line, i) => <p key={i}>{Number(c.format) === 2 ? <InlineText text={line} /> : line}</p>)}</div>;
    }
    case "Code": {
      const lines = str(c.code).split("\n");
      const highlighted = Array.isArray(c.highlightedLines) ? c.highlightedLines : [];
      return <div className="dv-code"><div className="dv-code-top"><span className="dv-code-dots">● ● ●</span><span>{str(c.language) || "code"}</span></div><pre dir="ltr"><code>{lines.map((line, i) => <span key={i} className={highlighted.includes(i + 1) ? "dv-highlight" : ""}>{Boolean(c.showLineNumbers) && <span className="dv-line-no">{i + 1}</span>}{line}{i < lines.length - 1 ? "\n" : ""}</span>)}</code></pre></div>;
    }
    case "Image": return <figure className="dv-figure"><img src={safeUrl(c.url)} alt={str(c.alt)} /><figcaption>{str(c.caption) || str(c.alt)}</figcaption></figure>;
    case "Table": {
      const headers = Array.isArray(c.headers) ? c.headers : [];
      const rows = Array.isArray(c.rows) ? c.rows : [];
      return <div className="dv-table-wrap"><table><thead><tr>{headers.map((header, i) => <th key={i}>{String(header)}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{Array.isArray(row?.cells) && row.cells.map((cell: unknown, j: number) => <td key={j}>{String(cell)}</td>)}</tr>)}</tbody></table></div>;
    }
    case "Alert": return <aside className={`dv-alert dv-alert-${Number(c.variant) || 1}`}><span className="dv-alert-icon">{Number(c.variant) === 2 ? "✓" : Number(c.variant) === 4 ? "!" : "i"}</span><div><strong>{str(c.title) || "Note"}</strong><p>{str(c.message)}</p></div></aside>;
    case "Quote": return <blockquote className="dv-quote"><p>{str(c.text)}</p>{Boolean(c.author) && <footer>— {str(c.author)}</footer>}</blockquote>;
    case "List": {
      const items = Array.isArray(c.items) ? c.items : [];
      const Tag = c.isOrdered ? "ol" : "ul";
      return <Tag className="dv-list">{items.map((value, i) => <li key={i}>{String(value)}</li>)}</Tag>;
    }
    case "Video": {
      const url = safeUrl(c.url);
      const match = /^https:\/\/(?:www\.)?youtube\.com\/(?:watch\?v=|embed\/)([\w-]{11})/.exec(url);
      return <div className="dv-media">{match ? <iframe src={`https://www.youtube-nocookie.com/embed/${match[1]}`} title="Video" loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <a href={url} target="_blank" rel="noopener noreferrer">Watch video · {str(c.provider)}</a>}</div>;
    }
    case "Link": return <a className="dv-link" href={safeUrl(c.url)} target={c.openInNewTab ? "_blank" : undefined} rel={c.openInNewTab ? "noopener noreferrer" : undefined}>{str(c.text)} <span aria-hidden="true">↗</span></a>;
    case "Divider": return <hr className="dv-divider" />;
    case "File": return <a className="dv-file" href={safeUrl(c.url)} download><span className="dv-file-icon">↓</span><span><strong>{str(c.fileName)}</strong><small>{str(c.contentType)}</small></span></a>;
    case "Embed": {
      const url = safeUrl(c.url);
      const embeddable = /^https:\/\/www\.openstreetmap\.org\/export\/embed\.html/.test(url);
      return <div className="dv-media">{embeddable ? <iframe src={url} title="Embedded content" loading="lazy" referrerPolicy="no-referrer" /> : <a href={url} target="_blank" rel="noopener noreferrer">Open embedded content ↗</a>}</div>;
    }
    default: return null;
  }
}

export function DocumentViewer({ document, eyebrow, aside }: { document: DocumentData; eyebrow?: string; aside?: ReactNode }) {
  const headings = document.components.filter(x => x.type === "Heading");
  return <div className="dv-page">
    <main className="dv-main">
      <div className="dv-eyebrow">{eyebrow || "Product guide"}<span className="dv-eyebrow-dot">•</span> Documentation</div>
      <h1 className="dv-title">{document.title}</h1>
      {document.description && <p className="dv-description">{document.description}</p>}
      <div className="dv-meta"><span>DocumentViewer documentation</span>{document.versionNumber ? <><span>·</span><span>Version {document.versionNumber}</span></> : <><span>·</span><span>Draft preview</span></>}</div>
      <div className="dv-content">{[...document.components].sort((a, b) => a.order - b.order).map(item => <Component key={item.id} item={item} />)}</div>
      <div className="dv-end">End of guide <span>✦</span></div>
    </main>
    {aside ?? (headings.length > 0 && <aside className="dv-toc"><div className="dv-toc-title">ON THIS PAGE</div>{headings.map(item => <a key={item.id} href={`#section-${item.id}`}>{str(item.content.text)}</a>)}</aside>)}
  </div>;
}
