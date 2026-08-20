"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Fuse from "fuse.js";
import { Icon } from "@/components/ui/Icon";
import type { SearchDoc } from "@/lib/search/build-index";

const KIND_ICON: Record<SearchDoc["kind"], string> = {
  chapter: "BookOpen",
  command: "Terminal",
  interview: "Target",
  glossary: "Library",
  concept: "Lightbulb",
  architecture: "Building2",
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open && docs.length === 0) {
      fetch("/search-index.json")
        .then((r) => r.json())
        .then(setDocs)
        .catch(() => setDocs([]));
    }
  }, [open, docs.length]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const fuse = useMemo(
    () =>
      new Fuse(docs, {
        keys: [
          { name: "title", weight: 2 },
          { name: "keywords", weight: 1 },
        ],
        threshold: 0.35,
      }),
    [docs],
  );

  const results = useMemo(() => {
    if (!query.trim()) return docs.slice(0, 8);
    return fuse.search(query).slice(0, 12).map((r) => r.item);
  }, [query, fuse, docs]);

  function go(href: string) {
    onClose();
    router.push(href);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-border-strong bg-bg-elevated shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Icon name="Search" size={16} className="text-fg-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                const item = results[activeIndex];
                if (item) go(item.href);
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Search commands, chapters, interview questions, glossary…"
            className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
          />
          <kbd className="rounded border border-border-strong px-1.5 py-0.5 text-[10px] text-fg-subtle">
            Esc
          </kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto py-2">
          {results.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-fg-subtle">No results yet.</div>
          )}
          {results.map((item, i) => (
            <button
              key={item.id}
              onClick={() => go(item.href)}
              onMouseEnter={() => setActiveIndex(i)}
              className={`flex w-full items-start gap-3 px-4 py-2.5 text-left ${
                i === activeIndex ? "bg-surface-hover" : ""
              }`}
            >
              <Icon name={KIND_ICON[item.kind]} size={15} className="mt-0.5 shrink-0 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-fg">{item.title}</span>
                <span className="block truncate text-xs text-fg-subtle">{item.subtitle}</span>
              </span>
              <span className="shrink-0 rounded-full border border-border-strong px-2 py-0.5 text-[10px] uppercase tracking-wide text-fg-subtle">
                {item.kind}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
