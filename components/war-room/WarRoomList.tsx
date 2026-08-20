"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { TroubleshootingScenarioCard } from "@/components/content/TroubleshootingScenarioCard";
import type { getAllTroubleshootingScenarios } from "@/lib/content-registry";

type Scenario = ReturnType<typeof getAllTroubleshootingScenarios>[number];

export function WarRoomList({ scenarios }: { scenarios: Scenario[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scenarios;
    return scenarios.filter((s) =>
      [s.title, s.chapterTitle, ...s.symptoms, ...s.possibleCauses].some((t) =>
        t.toLowerCase().includes(q),
      ),
    );
  }, [scenarios, query]);

  return (
    <div>
      <div className="mb-6 flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
        <Icon name="Search" size={15} className="text-fg-subtle" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by symptom, e.g. CrashLoopBackOff, disk full, 502…"
          className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
        />
      </div>

      <p className="mb-4 text-xs text-fg-subtle">
        {filtered.length} of {scenarios.length} incidents
      </p>

      <div className="space-y-4">
        {filtered.map((s) => (
          <div key={s.scenarioKey}>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wide text-fg-subtle">{s.chapterTitle}</p>
              <Link
                href={s.href}
                className="flex items-center gap-1 text-xs text-accent hover:text-accent-strong"
              >
                Full chapter <Icon name="ArrowUpRight" size={11} />
              </Link>
            </div>
            <TroubleshootingScenarioCard scenario={s} />
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-fg-subtle">No incidents match &quot;{query}&quot;.</p>
        )}
      </div>
    </div>
  );
}
