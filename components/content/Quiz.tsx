"use client";

import { useState } from "react";
import clsx from "clsx";
import { Icon } from "@/components/ui/Icon";
import { recordQuizAnswer } from "@/lib/progress/store";
import type { QuizQuestion } from "@/content/schema";

function Question({ chapterId, q }: { chapterId: string; q: QuizQuestion }) {
  const [selected, setSelected] = useState<number | null>(null);

  function choose(i: number) {
    if (selected !== null) return;
    setSelected(i);
    recordQuizAnswer(chapterId, q.id, i, q.options[i].correct);
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="mb-3 text-sm font-medium text-fg">{q.question}</p>
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const isSelected = selected === i;
          const showState = selected !== null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              className={clsx(
                "flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                !showState && "border-border-strong bg-bg-elevated hover:border-accent/60",
                showState && opt.correct && "border-green/50 bg-green/5 text-fg",
                showState && !opt.correct && isSelected && "border-red/50 bg-red/5 text-fg",
                showState && !opt.correct && !isSelected && "border-border bg-bg-elevated text-fg-subtle",
              )}
            >
              {showState && opt.correct && <Icon name="CheckCircle2" size={15} className="mt-0.5 shrink-0 text-green" />}
              {showState && !opt.correct && isSelected && (
                <Icon name="XCircle" size={15} className="mt-0.5 shrink-0 text-red" />
              )}
              <span>{opt.text}</span>
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div className="mt-3 rounded-md border border-border bg-bg-elevated p-3 text-xs text-fg-muted">
          {q.options[selected].explanation}
        </div>
      )}
    </div>
  );
}

export function Quiz({ chapterId, questions }: { chapterId: string; questions: QuizQuestion[] }) {
  return (
    <div className="space-y-3">
      {questions.map((q) => (
        <Question key={q.id} chapterId={chapterId} q={q} />
      ))}
    </div>
  );
}
