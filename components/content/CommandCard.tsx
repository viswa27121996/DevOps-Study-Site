"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { CommandEntry } from "@/content/schema";

export function CommandCard({ entry }: { entry: CommandEntry }) {
  const [open, setOpen] = useState(false);

  return (
    <div id={`cmd-${entry.id}`} className="scroll-mt-24 rounded-lg border border-border bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <code className="rounded bg-code-bg px-2 py-1 text-sm font-semibold text-accent-strong">
          {entry.command}
        </code>
        <span className="flex-1 truncate text-sm text-fg-muted">{entry.description}</span>
        <Icon
          name="ChevronDown"
          size={16}
          className={`shrink-0 text-fg-subtle transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="space-y-3 border-t border-border px-4 py-4 text-sm">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Syntax</p>
            <pre className="overflow-x-auto rounded-md bg-code-bg p-3 text-xs text-fg">
              <code>{entry.syntax}</code>
            </pre>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Example</p>
            <pre className="overflow-x-auto rounded-md bg-code-bg p-3 text-xs text-green">
              <code>{entry.example}</code>
            </pre>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
                DevOps use case
              </p>
              <p className="text-fg-muted">{entry.devOpsUseCase}</p>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
                Production use case
              </p>
              <p className="text-fg-muted">{entry.productionUseCase}</p>
            </div>
          </div>
          <div className="rounded-md border border-yellow/30 bg-yellow/5 p-3">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-yellow">
              <Icon name="AlertTriangle" size={13} /> Common mistake
            </p>
            <p className="text-fg-muted">{entry.commonMistake}</p>
          </div>
          <div className="rounded-md border border-violet/30 bg-violet/5 p-3">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet">
              <Icon name="Target" size={13} /> Interview question
            </p>
            <p className="text-fg-muted">{entry.interviewQuestion}</p>
          </div>
        </div>
      )}
    </div>
  );
}
