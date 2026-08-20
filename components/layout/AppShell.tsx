"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { Icon } from "@/components/ui/Icon";
import type { Category } from "@/content/schema";
import type { SpecialSection } from "@/content/categories";

export function AppShell({
  categories,
  specialSections,
  children,
}: {
  categories: Category[];
  specialSections: SpecialSection[];
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-bg-elevated lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar categories={categories} specialSections={specialSections} />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-border bg-bg-elevated">
            <Sidebar
              categories={categories}
              specialSections={specialSections}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-bg/85 px-4 py-3 backdrop-blur lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-md border border-border p-1.5 text-fg-muted hover:bg-surface lg:hidden"
            aria-label="Open navigation"
          >
            <Icon name="Menu" size={18} />
          </button>
          <button
            onClick={() => setPaletteOpen(true)}
            className="flex flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg-subtle hover:border-border-strong lg:max-w-sm"
          >
            <Icon name="Search" size={15} />
            <span className="flex-1 text-left">Search everything…</span>
            <kbd className="hidden rounded border border-border-strong px-1.5 py-0.5 text-[10px] sm:inline">
              Ctrl K
            </kbd>
          </button>
        </header>
        <main className="flex-1">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
