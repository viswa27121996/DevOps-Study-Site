import type { TroubleshootingScenario } from "@/content/schema";

export function TroubleshootingScenarioCard({ scenario }: { scenario: TroubleshootingScenario }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4 text-sm">
      <p className="mb-2 font-semibold text-fg">{scenario.title}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Symptoms</p>
          <ul className="list-inside list-disc text-fg-muted">
            {scenario.symptoms.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Possible causes</p>
          <ul className="list-inside list-disc text-fg-muted">
            {scenario.possibleCauses.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
      {scenario.commands && scenario.commands.length > 0 && (
        <pre className="mt-3 overflow-x-auto rounded-md bg-code-bg p-3 text-xs text-fg">
          <code>{scenario.commands.join("\n")}</code>
        </pre>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-red">Root cause</p>
          <p className="text-fg-muted">{scenario.rootCause}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-green">Fix</p>
          <p className="text-fg-muted">{scenario.fix}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">Prevention</p>
          <p className="text-fg-muted">{scenario.prevention}</p>
        </div>
      </div>
    </div>
  );
}
