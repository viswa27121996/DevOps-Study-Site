"use client";

import { useState } from "react";
import Link from "next/link";

export function GlossaryPopover({ term, definition, id }: { term: string; definition: string; id: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="cursor-help border-b border-dotted border-accent/60 text-accent-strong decoration-dotted underline-offset-4 hover:border-accent"
      >
        {term}
      </button>
      {open && (
        <span className="absolute left-0 top-full z-30 mt-2 block w-72 rounded-lg border border-border-strong bg-bg-elevated p-3 text-sm text-fg-muted shadow-xl">
          <span className="mb-1 block font-semibold text-fg">{term}</span>
          {definition}
          <Link
            href={`/glossary/${id}`}
            className="mt-2 block text-xs font-medium text-accent hover:text-accent-strong"
          >
            View in glossary →
          </Link>
        </span>
      )}
    </span>
  );
}
