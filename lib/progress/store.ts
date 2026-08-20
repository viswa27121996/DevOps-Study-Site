"use client";

import { CURRENT_VERSION, emptyProgress, PROGRESS_STORAGE_KEY, type ProgressState } from "./schema";

const listeners = new Set<() => void>();
let cache: ProgressState | null = null;
const SERVER_SNAPSHOT: ProgressState = emptyProgress();

function isBrowser() {
  return typeof window !== "undefined";
}

function migrate(raw: unknown): ProgressState {
  if (
    raw &&
    typeof raw === "object" &&
    "version" in raw &&
    (raw as { version?: number }).version === CURRENT_VERSION
  ) {
    return raw as ProgressState;
  }
  return emptyProgress();
}

function read(): ProgressState {
  if (!isBrowser()) return emptyProgress();
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    cache = raw ? migrate(JSON.parse(raw)) : emptyProgress();
  } catch {
    cache = emptyProgress();
  }
  return cache;
}

function write(next: ProgressState) {
  cache = next;
  if (isBrowser()) {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
  }
  listeners.forEach((l) => l());
}

export function getSnapshot(): ProgressState {
  return read();
}

export function getServerSnapshot(): ProgressState {
  return SERVER_SNAPSHOT;
}

export function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function setChapterCompleted(chapterId: string, completed: boolean) {
  const current = read();
  write({
    ...current,
    chapters: {
      ...current.chapters,
      [chapterId]: { completed, completedAt: completed ? new Date().toISOString() : undefined },
    },
  });
}

export function recordQuizAnswer(
  chapterId: string,
  questionId: string,
  selected: number,
  correct: boolean,
) {
  const current = read();
  const existing = current.quizzes[chapterId]?.answers ?? {};
  write({
    ...current,
    quizzes: {
      ...current.quizzes,
      [chapterId]: { answers: { ...existing, [questionId]: { selected, correct } } },
    },
  });
}

export function setFlashcardStatus(cardId: string, status: "new" | "know" | "revise") {
  const current = read();
  write({
    ...current,
    flashcards: {
      ...current.flashcards,
      [cardId]: { status, lastReviewedAt: new Date().toISOString() },
    },
  });
}

export function resetProgress() {
  write(emptyProgress());
}
