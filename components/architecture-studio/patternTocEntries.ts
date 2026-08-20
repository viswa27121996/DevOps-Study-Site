import type { ArchitecturePattern } from "@/content/schema";
import type { TocEntry } from "@/components/content/TableOfContents";

export function getPatternTocEntries(pattern: ArchitecturePattern): TocEntry[] {
  const entries: (TocEntry & { show: boolean })[] = [
    { id: "summary", emoji: "⚡", title: "30-Second Summary", show: true },
    { id: "diagram", emoji: "🏗", title: "Architecture", show: true },
    { id: "components", emoji: "🧩", title: "Components", show: true },
    { id: "data-flow", emoji: "🔄", title: "Data Flow", show: true },
    { id: "network-flow", emoji: "🌐", title: "Network Flow", show: !!pattern.networkFlow },
    { id: "failure-points", emoji: "⚠️", title: "Failure Points", show: pattern.failurePoints.length > 0 },
    { id: "scaling", emoji: "📈", title: "Scaling Strategy", show: true },
    { id: "security", emoji: "🔐", title: "Security", show: true },
    { id: "monitoring", emoji: "📊", title: "Monitoring", show: true },
    { id: "cost", emoji: "💰", title: "Cost Considerations", show: true },
    { id: "recovery", emoji: "🩹", title: "Recovery Strategy", show: true },
    {
      id: "related-concepts",
      emoji: "🔗",
      title: "Related Concepts",
      show: !!pattern.relatedConcepts?.length,
    },
    {
      id: "interview-questions",
      emoji: "🎯",
      title: "Interview Questions",
      show: !!pattern.interviewQuestions?.length,
    },
  ];
  return entries.filter((e) => e.show).map((e) => ({ id: e.id, emoji: e.emoji, title: e.title }));
}
