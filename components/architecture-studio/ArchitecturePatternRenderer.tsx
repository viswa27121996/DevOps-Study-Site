import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Markdown } from "@/components/content/Markdown";
import { ArchitectureDiagram } from "@/components/content/ArchitectureDiagram";
import { InterviewCard } from "@/components/content/InterviewCard";
import type { ArchitecturePattern } from "@/content/schema";

function Section({
  id,
  emoji,
  title,
  children,
}: {
  id: string;
  emoji: string;
  title: string;
  children: string;
}) {
  return (
    <section id={id} className="mb-8 scroll-mt-24">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
        <span aria-hidden>{emoji}</span> {title}
      </h2>
      <Markdown>{children}</Markdown>
    </section>
  );
}

export function ArchitecturePatternRenderer({ pattern }: { pattern: ArchitecturePattern }) {
  return (
    <div className="prose-content">
      <section id="summary" className="mb-8 scroll-mt-24 rounded-xl border border-accent/30 bg-accent-muted p-5">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-accent-strong">
          <span aria-hidden>⚡</span> 30-Second Summary
        </h2>
        <p className="text-sm leading-relaxed text-fg">{pattern.summary}</p>
      </section>

      <section id="diagram" className="mb-8 scroll-mt-24">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
          <span aria-hidden>🏗</span> Architecture
        </h2>
        <ArchitectureDiagram spec={pattern.diagram} />
      </section>

      <Section id="components" emoji="🧩" title="Components">
        {pattern.components}
      </Section>

      <Section id="data-flow" emoji="🔄" title="Data Flow">
        {pattern.dataFlow}
      </Section>

      {pattern.networkFlow && (
        <Section id="network-flow" emoji="🌐" title="Network Flow">
          {pattern.networkFlow}
        </Section>
      )}

      <section id="failure-points" className="mb-8 scroll-mt-24">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
          <span aria-hidden>⚠️</span> Failure Points
        </h2>
        <ul className="space-y-2">
          {pattern.failurePoints.map((f, i) => (
            <li
              key={i}
              className="flex items-start gap-2 rounded-md border border-red/20 bg-red/5 p-3 text-sm text-fg-muted"
            >
              <Icon name="AlertTriangle" size={14} className="mt-0.5 shrink-0 text-red" />
              {f}
            </li>
          ))}
        </ul>
      </section>

      <Section id="scaling" emoji="📈" title="Scaling Strategy">
        {pattern.scalingStrategy}
      </Section>

      <Section id="security" emoji="🔐" title="Security">
        {pattern.securityNotes}
      </Section>

      <Section id="monitoring" emoji="📊" title="Monitoring">
        {pattern.monitoringNotes}
      </Section>

      <Section id="cost" emoji="💰" title="Cost Considerations">
        {pattern.costConsiderations}
      </Section>

      <Section id="recovery" emoji="🩹" title="Recovery Strategy">
        {pattern.recoveryStrategy}
      </Section>

      {pattern.relatedConcepts && pattern.relatedConcepts.length > 0 && (
        <section id="related-concepts" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🔗</span> Related Concepts
          </h2>
          <div className="flex flex-wrap gap-2">
            {pattern.relatedConcepts.map((rc) => (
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

      {pattern.interviewQuestions && pattern.interviewQuestions.length > 0 && (
        <section id="interview-questions" className="mb-8 scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
            <span aria-hidden>🎯</span> Interview Questions
          </h2>
          <div className="space-y-2">
            {pattern.interviewQuestions.map((q) => (
              <InterviewCard key={q.id} q={q} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
