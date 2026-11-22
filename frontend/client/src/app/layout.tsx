import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "@viewer/document-viewer.css";
import "@viewer/client-shell.css";
import "@viewer/client-theme.css";

export const metadata: Metadata = { title: "DocumentViewer Docs", description: "Guides and documentation for DocumentViewer" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" dir="ltr" suppressHydrationWarning><head><Script id="client-theme-init" strategy="beforeInteractive">{`
    try {
      var saved = localStorage.getItem('documentviewer.client.theme');
      document.documentElement.dataset.clientTheme = saved === 'light' || saved === 'dark'
        ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch {
      document.documentElement.dataset.clientTheme = 'light';
    }
  `}</Script></head><body>{children}</body></html>;
}
