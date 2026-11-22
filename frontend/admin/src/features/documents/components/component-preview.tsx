import type { ComponentItem } from "../api/documents.api";

const string = (value: unknown) => typeof value === "string" ? value : "";
const safeUrl = (value: unknown) => {
  const url = string(value);
  return url.startsWith("/") && !url.startsWith("//") || /^https?:\/\//i.test(url) ? url : "#";
};

export function ComponentPreview({ item }: { item: ComponentItem }) {
  const c = item.content;
  switch (item.type) {
    case "Heading": return <p className="text-xl font-semibold">{string(c.text)}</p>;
    case "Text": return <p className="whitespace-pre-wrap text-sm leading-6">{string(c.text)}</p>;
    case "Code": return <div><p className="mb-2 text-xs text-muted-foreground">{string(c.language)}{c.showLineNumbers ? " · line numbers" : ""}</p><pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-sm text-slate-100"><code>{string(c.code)}</code></pre></div>;
    case "Image": return <div className="space-y-2"><img src={safeUrl(c.url)} alt={string(c.alt)} className="max-h-64 rounded-lg object-contain" /><p className="text-xs text-muted-foreground">{string(c.caption) || string(c.alt)}</p></div>;
    case "Table": {
      const headers = Array.isArray(c.headers) ? c.headers : [];
      const rows = Array.isArray(c.rows) ? c.rows : [];
      return <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr>{headers.map((header, index) => <th key={index} className="border border-border bg-muted px-3 py-2">{String(header)}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{Array.isArray(row?.cells) && row.cells.map((cell: unknown, cellIndex: number) => <td key={cellIndex} className="border border-border px-3 py-2">{String(cell)}</td>)}</tr>)}</tbody></table></div>;
    }
    case "Alert": return <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-100"><strong>{string(c.title) || "Alert"}</strong><p className="mt-1 whitespace-pre-wrap">{string(c.message)}</p></div>;
    case "Quote": return <blockquote className="border-l-4 border-primary/40 pl-4 text-sm italic">{string(c.text)}{Boolean(c.author) && <footer className="mt-2 text-xs not-italic text-muted-foreground">— {string(c.author)}</footer>}</blockquote>;
    case "List": {
      const items = Array.isArray(c.items) ? c.items : [];
      return c.isOrdered ? <ol className="list-inside list-decimal space-y-1 text-sm">{items.map((value, index) => <li key={index}>{String(value)}</li>)}</ol> : <ul className="list-inside list-disc space-y-1 text-sm">{items.map((value, index) => <li key={index}>{String(value)}</li>)}</ul>;
    }
    case "Video": return <a href={safeUrl(c.url)} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">Open video · {string(c.provider)}</a>;
    case "Link": return <a href={safeUrl(c.url)} target={c.openInNewTab ? "_blank" : undefined} rel={c.openInNewTab ? "noopener noreferrer" : undefined} className="text-sm text-primary underline">{string(c.text)}</a>;
    case "Divider": return <hr className="border-border" />;
    case "File": return <a href={safeUrl(c.url)} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">{string(c.fileName)}</a>;
    case "Embed": return <a href={safeUrl(c.url)} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">Open embedded content</a>;
  }
}
