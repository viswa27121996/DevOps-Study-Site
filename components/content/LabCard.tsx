import type { Lab } from "@/content/schema";

export function LabCard({ lab }: { lab: Lab }) {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-5 text-sm">
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Objective</p>
        <p className="text-fg-muted">{lab.objective}</p>
      </div>
      {lab.architecture && (
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Architecture</p>
          <p className="text-fg-muted">{lab.architecture}</p>
        </div>
      )}
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Prerequisites</p>
        <ul className="list-inside list-disc space-y-1 text-fg-muted">
          {lab.prerequisites.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Steps</p>
        <ol className="list-inside list-decimal space-y-1.5 text-fg-muted">
          {lab.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </div>
      {lab.expectedOutput && (
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Expected Output</p>
          <p className="text-fg-muted">{lab.expectedOutput}</p>
        </div>
      )}
      {lab.challenge && (
        <div className="rounded-md border border-accent/30 bg-accent-muted p-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent-strong">Challenge</p>
          <p className="text-fg-muted">{lab.challenge}</p>
        </div>
      )}
      {lab.solution && (
        <details className="rounded-md border border-border">
          <summary className="cursor-pointer px-3 py-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Solution
          </summary>
          <p className="border-t border-border px-3 py-2 text-fg-muted">{lab.solution}</p>
        </details>
      )}
      {lab.interviewTakeaway && (
        <div className="rounded-md border border-violet/30 bg-violet/5 p-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-violet">Interview Takeaway</p>
          <p className="text-fg-muted">{lab.interviewTakeaway}</p>
        </div>
      )}
    </div>
  );
}
