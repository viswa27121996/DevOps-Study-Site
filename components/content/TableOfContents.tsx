"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

export interface TocEntry {
  id: string;
  title: string;
  emoji: string;
}

export function TableOfContents({ entries }: { entries: TocEntry[] }) {
  const [activeId, setActiveId] = useState<string>(entries[0]?.id ?? "");

  useEffect(() => {
    const elements = entries
      .map((e) => document.getElementById(e.id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (observed) => {
        const visible = observed
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [entries]);

  if (entries.length === 0) return null;

  return (
    <nav className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-56 shrink-0 overflow-y-auto pl-2 xl:block">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
        On this page
      </p>
      <ul className="space-y-1 border-l border-border">
        {entries.map((e) => (
          <li key={e.id}>
            <a
              href={`#${e.id}`}
              className={clsx(
                "-ml-px block truncate border-l-2 py-1 pl-3 text-xs transition-colors",
                activeId === e.id
                  ? "border-accent text-accent-strong"
                  : "border-transparent text-fg-subtle hover:text-fg",
              )}
            >
              {e.emoji} {e.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
