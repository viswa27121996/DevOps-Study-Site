"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { GlossaryTerm } from "@/content/schema";

export function GlossaryList({ terms }: { terms: GlossaryTerm[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return terms;
    return terms.filter(
      (t) => t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q),
    );
  }, [terms, query]);

  return (
    <div>
      <div className="mb-6 flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
        <Icon name="Search" size={15} className="text-fg-subtle" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter glossary terms…"
          className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map((t) => (
          <Link
            key={t.id}
            href={`/glossary/${t.id}`}
            className="rounded-lg border border-border bg-surface p-4 hover:border-border-strong hover:bg-surface-hover"
          >
            <p className="mb-1 text-sm font-semibold text-fg">{t.term}</p>
            <p className="line-clamp-2 text-xs text-fg-subtle">{t.definition}</p>
          </Link>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full text-sm text-fg-subtle">No terms match &quot;{query}&quot;.</p>
        )}
      </div>
    </div>
  );
}
