import {
  ArchitecturePatternSchema,
  ChapterSchema,
  ChecklistSchema,
  DecisionTreeEntrySchema,
  type ArchitecturePattern,
  type Category,
  type Chapter,
  type Checklist,
  type DecisionTreeEntry,
} from "@/content/schema";
import { categories } from "@/content/categories";
import { glossaryTerms } from "@/content/glossary";
import { architecturePatterns } from "@/content/architecture-patterns";
import { checklists } from "@/content/checklists";
import { decisionTrees } from "@/content/decision-trees";
import { linuxChapters } from "@/content/linux";
import { networkingChapters } from "@/content/networking";
import { gitChapters } from "@/content/git";
import { dockerChapters } from "@/content/docker";
import { kubernetesChapters } from "@/content/kubernetes";
import { helmChapters } from "@/content/helm";
import { terraformChapters } from "@/content/terraform";
import { azureChapters } from "@/content/azure";
import { azureDevopsChapters } from "@/content/azure-devops";
import { cicdChapters } from "@/content/cicd";
import { monitoringChapters } from "@/content/monitoring";
import { sreChapters } from "@/content/sre";
import { devsecopsChapters } from "@/content/devsecops";
import { pythonChapters } from "@/content/python";
import { bashChapters } from "@/content/bash";
import { gitopsChapters } from "@/content/gitops";
import { platformEngineeringChapters } from "@/content/platform-engineering";

const chaptersByCategory: Record<string, Chapter[]> = {
  linux: linuxChapters,
  networking: networkingChapters,
  git: gitChapters,
  docker: dockerChapters,
  kubernetes: kubernetesChapters,
  helm: helmChapters,
  terraform: terraformChapters,
  azure: azureChapters,
  "azure-devops": azureDevopsChapters,
  cicd: cicdChapters,
  monitoring: monitoringChapters,
  sre: sreChapters,
  devsecops: devsecopsChapters,
  python: pythonChapters,
  bash: bashChapters,
  gitops: gitopsChapters,
  "platform-engineering": platformEngineeringChapters,
};

function validateChapters(byCategory: Record<string, Chapter[]>): Chapter[] {
  const seenIds = new Set<string>();
  const flat: Chapter[] = [];

  for (const [categoryId, chapters] of Object.entries(byCategory)) {
    for (const chapter of chapters) {
      const result = ChapterSchema.safeParse(chapter);
      if (!result.success) {
        throw new Error(
          `Invalid chapter in content/${categoryId}: ${result.error.issues
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("; ")}`,
        );
      }
      if (chapter.categoryId !== categoryId) {
        throw new Error(
          `Chapter "${chapter.id}" has categoryId "${chapter.categoryId}" but is registered under "${categoryId}"`,
        );
      }
      if (seenIds.has(chapter.id)) {
        throw new Error(`Duplicate chapter id "${chapter.id}" found across content/`);
      }
      seenIds.add(chapter.id);
      flat.push(chapter);
    }
  }

  return flat;
}

export const allChapters: Chapter[] = validateChapters(chaptersByCategory);

function validateArchitecturePatterns(patterns: ArchitecturePattern[]): ArchitecturePattern[] {
  const seenIds = new Set<string>();
  for (const pattern of patterns) {
    const result = ArchitecturePatternSchema.safeParse(pattern);
    if (!result.success) {
      throw new Error(
        `Invalid architecture pattern "${pattern.id ?? "unknown"}": ${result.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`,
      );
    }
    if (seenIds.has(pattern.id)) {
      throw new Error(`Duplicate architecture pattern id "${pattern.id}"`);
    }
    seenIds.add(pattern.id);
  }
  return patterns;
}

export const allArchitecturePatterns: ArchitecturePattern[] = validateArchitecturePatterns(
  architecturePatterns,
);

function validateWithSchema<T extends { id: string }>(
  items: T[],
  schema: { safeParse: (item: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } },
  kind: string,
): T[] {
  const seenIds = new Set<string>();
  for (const item of items) {
    const result = schema.safeParse(item);
    if (!result.success) {
      throw new Error(
        `Invalid ${kind} "${item.id ?? "unknown"}": ${(result.error?.issues ?? [])
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`,
      );
    }
    if (seenIds.has(item.id)) {
      throw new Error(`Duplicate ${kind} id "${item.id}"`);
    }
    seenIds.add(item.id);
  }
  return items;
}

export const allChecklists: Checklist[] = validateWithSchema(checklists, ChecklistSchema, "checklist");
export const allDecisionTrees: DecisionTreeEntry[] = validateWithSchema(
  decisionTrees,
  DecisionTreeEntrySchema,
  "decision tree",
);

export function getCategories(): Category[] {
  return [...categories].sort((a, b) => a.order - b.order);
}

export function getCategory(categoryId: string): Category | undefined {
  return categories.find((c) => c.id === categoryId);
}

export function getChaptersForCategory(categoryId: string): Chapter[] {
  return chaptersByCategory[categoryId] ?? [];
}

export function getChapter(categoryId: string, slug: string): Chapter | undefined {
  return getChaptersForCategory(categoryId).find((c) => c.slug === slug);
}

export function getAllChapterParams(): { category: string; chapter: string }[] {
  return allChapters.map((c) => ({ category: c.categoryId, chapter: c.slug }));
}

export function getAllCategoryParams(): { category: string }[] {
  return categories.map((c) => ({ category: c.id }));
}

export function getAllInterviewQuestions() {
  return allChapters.flatMap((chapter) =>
    (chapter.interviewQuestions ?? []).map((q) => ({
      ...q,
      chapterTitle: chapter.title,
      categoryId: chapter.categoryId,
      href: `/${chapter.categoryId}/${chapter.slug}#interview-questions`,
    })),
  );
}

export function getAllCommands() {
  return allChapters.flatMap((chapter) =>
    (chapter.commands ?? []).map((cmd) => ({
      ...cmd,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      categoryId: chapter.categoryId,
      href: `/${chapter.categoryId}/${chapter.slug}#cmd-${cmd.id}`,
    })),
  );
}

export function getAllSelfCheckQuestions() {
  return allChapters.flatMap((chapter) =>
    (chapter.selfCheck ?? []).map((q) => ({
      ...q,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      categoryId: chapter.categoryId,
      href: `/${chapter.categoryId}/${chapter.slug}#self-check`,
    })),
  );
}

export function getAllFlashcards() {
  return allChapters.flatMap((chapter) =>
    (chapter.flashcards ?? []).map((f) => ({
      ...f,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      categoryId: chapter.categoryId,
      cardId: `${chapter.id}:${f.id}`,
    })),
  );
}

export function getAllQuickRecall() {
  return allChapters
    .filter((c) => c.quickRecall)
    .map((c) => ({
      chapterId: c.id,
      chapterTitle: c.title,
      categoryId: c.categoryId,
      slug: c.slug,
      quickRecall: c.quickRecall!,
    }));
}

export function getAllLabs() {
  return allChapters
    .filter((c) => c.lab)
    .map((c) => ({
      chapterId: c.id,
      chapterTitle: c.title,
      categoryId: c.categoryId,
      slug: c.slug,
      lab: c.lab!,
    }));
}

export function getAllTroubleshootingScenarios() {
  return allChapters.flatMap((chapter) =>
    (chapter.troubleshootingScenarios ?? []).map((scenario) => ({
      ...scenario,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      categoryId: chapter.categoryId,
      slug: chapter.slug,
      scenarioKey: `${chapter.id}:${scenario.id}`,
      href: `/${chapter.categoryId}/${chapter.slug}#troubleshooting`,
    })),
  );
}

export function getArchitecturePatterns(): ArchitecturePattern[] {
  return allArchitecturePatterns;
}

export function getArchitecturePattern(slug: string): ArchitecturePattern | undefined {
  return allArchitecturePatterns.find((p) => p.slug === slug);
}

export function getAllArchitecturePatternParams(): { pattern: string }[] {
  return allArchitecturePatterns.map((p) => ({ pattern: p.slug }));
}

export function getChecklists(): Checklist[] {
  return allChecklists;
}

export function getDecisionTrees(): DecisionTreeEntry[] {
  return allDecisionTrees;
}

export function getDecisionTree(slug: string): DecisionTreeEntry | undefined {
  return allDecisionTrees.find((t) => t.slug === slug);
}

export function getAllDecisionTreeParams(): { tree: string }[] {
  return allDecisionTrees.map((t) => ({ tree: t.slug }));
}

export function getAllComparisons() {
  return allChapters.flatMap((chapter) =>
    (chapter.comparisons ?? []).map((c) => ({
      ...c,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      categoryId: chapter.categoryId,
      href: `/${chapter.categoryId}/${chapter.slug}`,
    })),
  );
}

export function getGlossaryTerms() {
  return [...glossaryTerms].sort((a, b) => a.term.localeCompare(b.term));
}

export function getGlossaryTerm(id: string) {
  return glossaryTerms.find((t) => t.id === id);
}

export function getAllGlossaryParams(): { term: string }[] {
  return glossaryTerms.map((t) => ({ term: t.id }));
}

/** Total countable "progress items" per category: chapters + self-check quizzes + flashcards. */
export function getCategoryTotals(categoryId: string) {
  const chapters = getChaptersForCategory(categoryId);
  const quizCount = chapters.reduce((sum, c) => sum + (c.selfCheck?.length ?? 0), 0);
  const flashcardCount = chapters.reduce((sum, c) => sum + (c.flashcards?.length ?? 0), 0);
  return {
    chapterCount: chapters.length,
    quizCount,
    flashcardCount,
    totalItems: chapters.length + quizCount + flashcardCount,
  };
}
