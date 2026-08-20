"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { TroubleshootingNode } from "@/content/schema";

export function TroubleshootingTree({ root }: { root: TroubleshootingNode }) {
  const [path, setPath] = useState<{ label: string; node: TroubleshootingNode }[]>([
    { label: "Start", node: root },
  ]);

  const current = path[path.length - 1].node;

  function choose(label: string, next: TroubleshootingNode) {
    setPath((p) => [...p, { label, node: next }]);
  }

  function reset() {
    setPath([{ label: "Start", node: root }]);
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      {path.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-1 text-xs text-fg-subtle">
          {path.map((p, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <Icon name="ChevronRight" size={12} />}
              {p.label}
            </span>
          ))}
        </div>
      )}

      <p className="mb-4 text-sm font-medium text-fg">{current.question}</p>

      {current.branches && current.branches.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {current.branches.map((b) => (
            <button
              key={b.label}
              onClick={() => choose(b.label, b.next)}
              className="rounded-md border border-border-strong bg-bg-elevated px-3 py-1.5 text-sm text-fg hover:border-accent/60 hover:text-accent-strong"
            >
              {b.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-green/30 bg-green/5 p-3 text-sm text-fg-muted">
          <span className="mb-1 flex items-center gap-1.5 font-semibold text-green">
            <Icon name="Flag" size={13} /> Conclusion
          </span>
          {current.conclusion}
        </div>
      )}

      {path.length > 1 && (
        <button
          onClick={reset}
          className="mt-4 flex items-center gap-1 text-xs text-fg-subtle hover:text-fg"
        >
          <Icon name="RotateCcw" size={12} /> Start over
        </button>
      )}
    </div>
  );
}
