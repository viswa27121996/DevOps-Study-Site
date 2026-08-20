"use client";

import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { toggleChecklistItem, useChecklistState, isChecklistItemChecked } from "@/lib/checklist-store";
import type { Checklist } from "@/content/schema";

export function ChecklistCard({ checklist }: { checklist: Checklist }) {
  const state = useChecklistState();
  const doneCount = checklist.items.filter((_, i) =>
    isChecklistItemChecked(state, checklist.id, i),
  ).length;

  return (
    <div id={checklist.slug} className="scroll-mt-24 rounded-xl border border-border bg-surface p-5">
      <div className="mb-3">
        <h2 className="mb-1 text-sm font-semibold text-fg">{checklist.title}</h2>
        <p className="mb-2 text-xs text-fg-subtle">{checklist.description}</p>
        <ProgressBar pct={Math.round((doneCount / checklist.items.length) * 100)} size="sm" />
      </div>
      <ul className="space-y-1.5">
        {checklist.items.map((item, i) => {
          const checked = isChecklistItemChecked(state, checklist.id, i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggleChecklistItem(checklist.id, i)}
                className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-hover"
              >
                <Icon
                  name={checked ? "CheckSquare" : "Square"}
                  size={16}
                  className={`mt-0.5 shrink-0 ${checked ? "text-green" : "text-fg-subtle"}`}
                />
                <span className={checked ? "text-fg-subtle line-through" : "text-fg-muted"}>
                  {item}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
