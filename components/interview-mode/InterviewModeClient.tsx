"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Icon } from "@/components/ui/Icon";
import type { getAllInterviewQuestions } from "@/lib/content-registry";
import type { Category } from "@/content/schema";

type InterviewQ = ReturnType<typeof getAllInterviewQuestions>[number];

const LEVEL_COLOR: Record<string, string> = {
  beginner: "text-green border-green/30 bg-green/5",
  intermediate: "text-accent border-accent/30 bg-accent/5",
  advanced: "text-violet border-violet/30 bg-violet/5",
  scenario: "text-yellow border-yellow/30 bg-yellow/5",
  architecture: "text-violet border-violet/30 bg-violet/5",
  senior: "text-red border-red/30 bg-red/5",
};

const LEVELS = ["beginner", "intermediate", "advanced", "scenario", "architecture", "senior"];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function InterviewModeClient({
  questions,
  categories,
}: {
  questions: InterviewQ[];
  categories: Category[];
}) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [order, setOrder] = useState<InterviewQ[]>(questions);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const filtered = useMemo(() => {
    return order.filter(
      (q) =>
        (categoryFilter === "all" || q.categoryId === categoryFilter) &&
        (levelFilter === "all" || q.level === levelFilter),
    );
  }, [order, categoryFilter, levelFilter]);

  const clampedIndex = Math.min(index, Math.max(0, filtered.length - 1));
  const current = filtered[clampedIndex];

  function applyFilterChange(next: () => void) {
    next();
    setIndex(0);
    setRevealed(false);
  }

  function go(delta: number) {
    if (filtered.length === 0) return;
    setIndex((i) => (i + delta + filtered.length) % filtered.length);
    setRevealed(false);
  }

  function reshuffle() {
    setOrder(shuffle(questions));
    setIndex(0);
    setRevealed(false);
  }

  const availableCategories = categories.filter((c) =>
    questions.some((q) => q.categoryId === c.id),
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <select
          value={categoryFilter}
          onChange={(e) => applyFilterChange(() => setCategoryFilter(e.target.value))}
          className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
        >
          <option value="all">All chapters</option>
          {availableCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          value={levelFilter}
          onChange={(e) => applyFilterChange(() => setLevelFilter(e.target.value))}
          className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg capitalize"
        >
          <option value="all">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l} className="capitalize">
              {l}
            </option>
          ))}
        </select>
        <button
          onClick={reshuffle}
          className="ml-auto flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-sm text-fg-muted hover:bg-surface"
        >
          <Icon name="Shuffle" size={14} /> Shuffle
        </button>
      </div>

      {!current ? (
        <p className="text-sm text-fg-subtle">No questions match this filter.</p>
      ) : (
        <div>
          <div className="mb-3 flex items-center justify-between text-xs text-fg-subtle">
            <span>
              {clampedIndex + 1} / {filtered.length}
            </span>
            <span>{current.chapterTitle}</span>
          </div>

          <div className="rounded-xl border border-border-strong bg-surface p-6">
            <span
              className={clsx(
                "mb-4 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                LEVEL_COLOR[current.level],
              )}
            >
              {current.level}
            </span>
            <p className="mb-6 text-lg font-medium text-fg">{current.question}</p>

            {revealed ? (
              <div className="rounded-lg border border-border bg-bg-elevated p-4 text-sm text-fg-muted">
                {current.answer}
              </div>
            ) : (
              <button
                onClick={() => setRevealed(true)}
                className="flex items-center gap-2 rounded-md border border-accent/40 bg-accent-muted px-4 py-2 text-sm font-medium text-accent-strong hover:border-accent"
              >
                <Icon name="Eye" size={15} /> Think, then reveal the answer
              </button>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              onClick={() => go(-1)}
              className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-fg-muted hover:bg-surface"
            >
              <Icon name="ArrowLeft" size={14} /> Previous
            </button>
            <Link
              href={current.href}
              className="flex items-center gap-1 text-xs text-fg-subtle hover:text-fg"
            >
              View in chapter <Icon name="ArrowUpRight" size={11} />
            </Link>
            <button
              onClick={() => go(1)}
              className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-fg-muted hover:bg-surface"
            >
              Next <Icon name="ArrowRight" size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
