"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const key = "documentviewer.client.theme";

function preferredTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* Storage may be unavailable. */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ClientThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const initial = preferredTheme();
    document.documentElement.dataset.clientTheme = initial;
    queueMicrotask(() => setTheme(initial));

    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      const next = preferredTheme();
      document.documentElement.dataset.clientTheme = next;
      setTheme(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function changeTheme(next: Theme) {
    document.documentElement.dataset.clientTheme = next;
    setTheme(next);
    try { window.localStorage.setItem(key, next); } catch { /* The current tab still uses the selected theme. */ }
  }

  return <div className="client-theme-switch" role="group" aria-label="Color theme">
    <button type="button" className={theme === "light" ? "active" : ""} aria-label="Light theme" aria-pressed={theme === "light"} onClick={() => changeTheme("light")}><Sun size={16} /><span>Light</span></button>
    <button type="button" className={theme === "dark" ? "active" : ""} aria-label="Dark theme" aria-pressed={theme === "dark"} onClick={() => changeTheme("dark")}><Moon size={16} /><span>Dark</span></button>
  </div>;
}
