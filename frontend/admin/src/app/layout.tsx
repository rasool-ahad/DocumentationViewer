import type { Metadata } from "next";
import "./globals.css";
import "@viewer/document-viewer.css";
import "@viewer/client-shell.css";
import "@viewer/client-theme.css";

export const metadata: Metadata = {
  title: "DocViewer Admin",
  description: "Manage your DocViewer workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
