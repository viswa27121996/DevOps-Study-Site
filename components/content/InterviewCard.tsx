"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { InterviewQuestion } from "@/content/schema";

const LEVEL_COLOR: Record<InterviewQuestion["level"], string> = {
  beginner: "text-green border-green/30 bg-green/5",
  intermediate: "text-accent border-accent/30 bg-accent/5",
  advanced: "text-violet border-violet/30 bg-violet/5",
  scenario: "text-yellow border-yellow/30 bg-yellow/5",
  architecture: "text-violet border-violet/30 bg-violet/5",
  senior: "text-red border-red/30 bg-red/5",
};

export function InterviewCard({ q }: { q: InterviewQuestion }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="mb-2 flex items-center gap-2">
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${LEVEL_COLOR[q.level]}`}
        >
          {q.level}
        </span>
      </div>
      <p className="mb-3 text-sm font-medium text-fg">{q.question}</p>
      {revealed ? (
        <p className="rounded-md border border-border bg-bg-elevated p-3 text-sm text-fg-muted">
          {q.answer}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-strong"
        >
          <Icon name="Eye" size={13} /> Reveal senior-level answer
        </button>
      )}
    </div>
  );
}
