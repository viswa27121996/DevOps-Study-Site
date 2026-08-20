import { getCategoryTotals, getChaptersForCategory } from "@/lib/content-registry";
import type { ProgressState } from "./schema";

export interface CategoryProgress {
  done: number;
  total: number;
  pct: number;
  hasContent: boolean;
}

export function getCategoryProgress(categoryId: string, progress: ProgressState): CategoryProgress {
  const { totalItems } = getCategoryTotals(categoryId);
  if (totalItems === 0) {
    return { done: 0, total: 0, pct: 0, hasContent: false };
  }

  const chapters = getChaptersForCategory(categoryId);
  let done = 0;

  for (const chapter of chapters) {
    if (progress.chapters[chapter.id]?.completed) done += 1;

    const quizAnswers = progress.quizzes[chapter.id]?.answers ?? {};
    for (const q of chapter.selfCheck ?? []) {
      if (quizAnswers[q.id]?.correct) done += 1;
    }

    for (const f of chapter.flashcards ?? []) {
      const cardId = `${chapter.id}:${f.id}`;
      if (progress.flashcards[cardId]?.status === "know") done += 1;
    }
  }

  const pct = Math.round((done / totalItems) * 100);
  return { done, total: totalItems, pct, hasContent: true };
}
