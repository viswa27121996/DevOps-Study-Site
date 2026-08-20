"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { DailyRevisionQuestion } from "./DailyRevisionQuestion";
import type { getAllSelfCheckQuestions } from "@/lib/content-registry";
import type { Category } from "@/content/schema";

type QuestionRow = ReturnType<typeof getAllSelfCheckQuestions>[number];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const COUNT_OPTIONS = [5, 10, 15];

export function DailyRevisionClient({
  questions,
  categories,
}: {
  questions: QuestionRow[];
  categories: Category[];
}) {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [count, setCount] = useState(5);
  const [currentSet, setCurrentSet] = useState<QuestionRow[] | null>(null);

  const availableCategories = categories.filter((c) =>
    questions.some((q) => q.categoryId === c.id),
  );

  function regenerate(nextCategory = categoryFilter, nextCount = count) {
    const pool =
      nextCategory === "all" ? questions : questions.filter((q) => q.categoryId === nextCategory);
    setCurrentSet(shuffle(pool).slice(0, nextCount));
  }

  useEffect(() => {
    // Randomized set must be generated client-side only (Math.random() would otherwise
    // differ between server and client render and cause a hydration mismatch).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    regenerate();
    // Intentionally run once on mount only — regenerate() is redefined every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            regenerate(e.target.value, count);
          }}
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
          value={count}
          onChange={(e) => {
            const n = Number(e.target.value);
            setCount(n);
            regenerate(categoryFilter, n);
          }}
          className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
        >
          {COUNT_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n} questions
            </option>
          ))}
        </select>
        <button
          onClick={() => regenerate()}
          className="ml-auto flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-sm text-fg-muted hover:bg-surface"
        >
          <Icon name="RotateCcw" size={14} /> New set
        </button>
      </div>

      {currentSet === null ? (
        <p className="text-sm text-fg-subtle">Loading today&apos;s set…</p>
      ) : currentSet.length === 0 ? (
        <p className="text-sm text-fg-subtle">No questions available for this filter.</p>
      ) : (
        <div className="space-y-3">
          {currentSet.map((row, i) => (
            <DailyRevisionQuestion key={`${row.chapterId}:${row.id}:${i}`} row={row} />
          ))}
        </div>
      )}
    </div>
  );
}
