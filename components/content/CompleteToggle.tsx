"use client";

import { Icon } from "@/components/ui/Icon";
import { useProgress } from "@/lib/progress/useProgress";
import { setChapterCompleted } from "@/lib/progress/store";

export function CompleteToggle({ chapterId }: { chapterId: string }) {
  const progress = useProgress();
  const completed = progress.chapters[chapterId]?.completed ?? false;

  return (
    <button
      type="button"
      onClick={() => setChapterCompleted(chapterId, !completed)}
      className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
        completed
          ? "border-green/40 bg-green/10 text-green"
          : "border-border-strong text-fg-muted hover:border-accent/60 hover:text-accent-strong"
      }`}
    >
      <Icon name={completed ? "CheckCircle2" : "Circle"} size={14} />
      {completed ? "Completed" : "Mark as complete"}
    </button>
  );
}
