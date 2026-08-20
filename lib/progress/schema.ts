export const PROGRESS_STORAGE_KEY = "study-site:progress:v1";
export const CURRENT_VERSION = 1 as const;

export interface ProgressState {
  version: typeof CURRENT_VERSION;
  chapters: Record<string, { completed: boolean; completedAt?: string }>;
  quizzes: Record<string, { answers: Record<string, { selected: number; correct: boolean }> }>;
  flashcards: Record<string, { status: "new" | "know" | "revise"; lastReviewedAt: string }>;
}

export function emptyProgress(): ProgressState {
  return {
    version: CURRENT_VERSION,
    chapters: {},
    quizzes: {},
    flashcards: {},
  };
}
