import type { Chapter } from "@/content/schema";
import type { TocEntry } from "./TableOfContents";

export function getTocEntries(chapter: Chapter): TocEntry[] {
  const entries: (TocEntry & { show: boolean })[] = [
    { id: "summary", emoji: "⚡", title: "30-Second Summary", show: true },
    { id: "why-it-exists", emoji: "🤔", title: "Why Does This Exist?", show: !!chapter.whyItExists },
    { id: "simple-explanation", emoji: "🧠", title: "Simple Explanation", show: !!chapter.simpleExplanation },
    { id: "under-the-hood", emoji: "🔬", title: "Under the Hood", show: !!chapter.underTheHood },
    { id: "architecture", emoji: "🏗", title: "Architecture", show: !!chapter.architecture },
    { id: "how-it-works", emoji: "🔄", title: "How It Works", show: !!chapter.howItWorks },
    { id: "real-world-example", emoji: "🌍", title: "Real-World Example", show: !!chapter.realWorldExample },
    { id: "commands", emoji: "💻", title: "Commands", show: !!chapter.commands?.length },
    { id: "lab", emoji: "🧪", title: "Hands-On Lab", show: !!chapter.lab },
    {
      id: "troubleshooting",
      emoji: "🚨",
      title: "Troubleshooting",
      show: !!(chapter.troubleshootingScenarios?.length || chapter.troubleshootingTree),
    },
    { id: "common-mistakes", emoji: "⚠️", title: "Common Mistakes", show: !!chapter.commonMistakes?.length },
    { id: "best-practices", emoji: "✅", title: "Best Practices", show: !!chapter.bestPractices?.length },
    { id: "related-concepts", emoji: "🔗", title: "Related Concepts", show: !!chapter.relatedConcepts?.length },
    { id: "interview-questions", emoji: "🎯", title: "Interview Questions", show: !!chapter.interviewQuestions?.length },
    { id: "quick-recall", emoji: "⚡", title: "Interview Quick Recall", show: !!chapter.quickRecall },
    { id: "flashcards", emoji: "🗂", title: "Flashcards", show: !!chapter.flashcards?.length },
    { id: "self-check", emoji: "🧠", title: "Self Check", show: !!chapter.selfCheck?.length },
  ];
  return entries
    .filter((e) => e.show)
    .map((e) => ({ id: e.id, emoji: e.emoji, title: e.title }));
}
