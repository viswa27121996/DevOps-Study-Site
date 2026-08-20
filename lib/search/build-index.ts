import type { ArchitecturePattern, Chapter, GlossaryTerm } from "@/content/schema";

export interface SearchDoc {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  href: string;
  kind: "chapter" | "command" | "interview" | "glossary" | "concept" | "architecture";
  keywords: string;
}

export function buildSearchIndex(
  chapters: Chapter[],
  glossary: GlossaryTerm[],
  architecturePatterns: ArchitecturePattern[] = [],
): SearchDoc[] {
  const docs: SearchDoc[] = [];

  for (const chapter of chapters) {
    const base = `/${chapter.categoryId}/${chapter.slug}`;

    docs.push({
      id: `chapter:${chapter.id}`,
      title: chapter.title,
      subtitle: chapter.summary.slice(0, 120),
      category: chapter.categoryId,
      href: base,
      kind: "chapter",
      keywords: `${chapter.title} ${chapter.description}`,
    });

    for (const cmd of chapter.commands ?? []) {
      docs.push({
        id: `command:${chapter.id}:${cmd.id}`,
        title: cmd.command,
        subtitle: cmd.description.slice(0, 120),
        category: chapter.categoryId,
        href: `${base}#cmd-${cmd.id}`,
        kind: "command",
        keywords: `${cmd.command} ${cmd.syntax} ${cmd.description}`,
      });
    }

    for (const q of chapter.interviewQuestions ?? []) {
      docs.push({
        id: `interview:${chapter.id}:${q.id}`,
        title: q.question,
        subtitle: `${chapter.title} — ${q.level}`,
        category: chapter.categoryId,
        href: `${base}#interview-questions`,
        kind: "interview",
        keywords: `${q.question} ${q.answer}`,
      });
    }
  }

  for (const pattern of architecturePatterns) {
    docs.push({
      id: `architecture:${pattern.id}`,
      title: pattern.title,
      subtitle: pattern.summary.slice(0, 120),
      category: "architecture-studio",
      href: `/architecture-studio/${pattern.slug}`,
      kind: "architecture",
      keywords: `${pattern.title} ${pattern.summary}`,
    });
  }

  for (const term of glossary) {
    docs.push({
      id: `glossary:${term.id}`,
      title: term.term,
      subtitle: term.definition.slice(0, 120),
      category: "glossary",
      href: `/glossary/${term.id}`,
      kind: "glossary",
      keywords: `${term.term} ${term.definition}`,
    });
  }

  return docs;
}
