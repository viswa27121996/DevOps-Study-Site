import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ConceptCard } from "./ConceptCard";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { CommandCard } from "./CommandCard";
import { InterviewCard } from "./InterviewCard";
import { Quiz } from "./Quiz";
import { Flashcard } from "./Flashcard";
import { TroubleshootingTree } from "./TroubleshootingTree";
import { LabCard } from "./LabCard";
import { TroubleshootingScenarioCard } from "./TroubleshootingScenarioCard";
import type { Chapter } from "@/content/schema";

export function ChapterRenderer({ chapter }: { chapter: Chapter }) {
  return (
    <div className="prose-content">
      <section id="summary" className="mb-8 scroll-mt-24 rounded-xl border border-accent/30 bg-accent-muted p-5">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-accent-strong">
          <span aria-hidden>⚡</span> 30-Second Summary
        </h2>
        <p className="text-sm leading-relaxed text-fg">{chapter.summary}</p>
      </section>

      {chapter.whyItExists && (
        <ConceptCard id="why-it-exists" emoji="🤔" title="Why Does This Exist?">
          {chapter.whyItExists}
        </ConceptCard>
      )}

      {chapter.simpleExplanation && (
        <ConceptCard id="simple-explanation" emoji="🧠" title="Simple Explanation">
          {chapter.simpleExplanation}
        </ConceptCard>
      )}

      {chapter.underTheHood && (
        <ConceptCard id="under-the-hood" emoji="🔬" title="Under the Hood">
          {chapter.underTheHood}
        </ConceptCard>
      )}

      {chapter.architecture && (
        <section id="architecture" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🏗</span> Architecture
          </h2>
          <ArchitectureDiagram spec={chapter.architecture} />
        </section>
      )}

      {chapter.howItWorks && (
        <ConceptCard id="how-it-works" emoji="🔄" title="How It Works">
          {chapter.howItWorks}
        </ConceptCard>
      )}

      {chapter.realWorldExample && (
        <ConceptCard id="real-world-example" emoji="🌍" title="Real-World Example">
          {chapter.realWorldExample}
        </ConceptCard>
      )}

      {chapter.commands && chapter.commands.length > 0 && (
        <section id="commands" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>💻</span> Commands
          </h2>
          <div className="space-y-2">
            {chapter.commands.map((cmd) => (
              <CommandCard key={cmd.id} entry={cmd} />
            ))}
          </div>
        </section>
      )}

      {chapter.lab && (
        <section id="lab" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🧪</span> Hands-On Lab
          </h2>
          <LabCard lab={chapter.lab} />
        </section>
      )}

      {(chapter.troubleshootingScenarios?.length || chapter.troubleshootingTree) && (
        <section id="troubleshooting" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🚨</span> Troubleshooting
          </h2>
          {chapter.troubleshootingTree && (
            <div className="mb-4">
              <TroubleshootingTree root={chapter.troubleshootingTree} />
            </div>
          )}
          <div className="space-y-3">
            {chapter.troubleshootingScenarios?.map((s) => (
              <TroubleshootingScenarioCard key={s.id} scenario={s} />
            ))}
          </div>
        </section>
      )}

      {chapter.commonMistakes && chapter.commonMistakes.length > 0 && (
        <section id="common-mistakes" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>⚠️</span> Common Mistakes
          </h2>
          <ul className="space-y-2">
            {chapter.commonMistakes.map((m, i) => (
              <li key={i} className="flex items-start gap-2 rounded-md border border-yellow/20 bg-yellow/5 p-3 text-sm text-fg-muted">
                <Icon name="AlertTriangle" size={14} className="mt-0.5 shrink-0 text-yellow" />
                {m}
              </li>
            ))}
          </ul>
        </section>
      )}

      {chapter.bestPractices && chapter.bestPractices.length > 0 && (
        <section id="best-practices" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>✅</span> Best Practices
          </h2>
          <ul className="space-y-2">
            {chapter.bestPractices.map((m, i) => (
              <li key={i} className="flex items-start gap-2 rounded-md border border-green/20 bg-green/5 p-3 text-sm text-fg-muted">
                <Icon name="CheckCircle2" size={14} className="mt-0.5 shrink-0 text-green" />
                {m}
              </li>
            ))}
          </ul>
        </section>
      )}

      {chapter.relatedConcepts && chapter.relatedConcepts.length > 0 && (
        <section id="related-concepts" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🔗</span> Related Concepts
          </h2>
          <div className="flex flex-wrap gap-2">
            {chapter.relatedConcepts.map((rc) => (
              <Link
                key={rc.href}
                href={rc.href}
                className="flex items-center gap-1 rounded-full border border-border-strong bg-surface px-3 py-1.5 text-xs text-fg-muted hover:border-accent/60 hover:text-accent-strong"
              >
                {rc.label}
                <Icon name="ArrowUpRight" size={12} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {chapter.interviewQuestions && chapter.interviewQuestions.length > 0 && (
        <section id="interview-questions" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🎯</span> Interview Questions
          </h2>
          <div className="space-y-2">
            {chapter.interviewQuestions.map((q) => (
              <InterviewCard key={q.id} q={q} />
            ))}
          </div>
        </section>
      )}

      {chapter.quickRecall && (
        <section id="quick-recall" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>⚡</span> Interview Quick Recall
          </h2>
          <pre className="overflow-x-auto rounded-xl border border-accent/30 bg-accent-muted p-4 text-xs leading-relaxed text-fg">
            <code>{chapter.quickRecall}</code>
          </pre>
        </section>
      )}

      {chapter.flashcards && chapter.flashcards.length > 0 && (
        <section id="flashcards" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🗂</span> Flashcards
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {chapter.flashcards.map((f) => (
              <Flashcard key={f.id} chapterId={chapter.id} card={f} />
            ))}
          </div>
        </section>
      )}

      {chapter.selfCheck && chapter.selfCheck.length > 0 && (
        <section id="self-check" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🧠</span> Self Check
          </h2>
          <Quiz chapterId={chapter.id} questions={chapter.selfCheck} />
        </section>
      )}
    </div>
  );
}
