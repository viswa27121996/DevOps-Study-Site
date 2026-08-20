"use client";

import { useMemo, useState } from "react";
import { calculateDowntimeBudget, formatDuration } from "@/lib/sre-math";

const PRESETS = ["99", "99.9", "99.95", "99.99", "99.999"];

export function AvailabilityCalculator() {
  const [slo, setSlo] = useState("99.9");

  const parsed = Number(slo);
  const valid = slo.trim() !== "" && !Number.isNaN(parsed) && parsed >= 0 && parsed <= 100;
  const budget = useMemo(() => calculateDowntimeBudget(valid ? parsed : 0), [valid, parsed]);

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h3 className="mb-1 text-sm font-semibold text-fg">Availability / Downtime Calculator</h3>
      <p className="mb-4 text-xs text-fg-subtle">
        How much downtime does an SLO actually allow you?
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setSlo(p)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              slo === p
                ? "border-accent bg-accent-muted text-accent-strong"
                : "border-border-strong text-fg-muted hover:border-accent/60"
            }`}
          >
            {p}%
          </button>
        ))}
      </div>

      <label className="mb-4 block">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-fg-subtle">
          Custom SLO target (%)
        </span>
        <input
          type="number"
          min={0}
          max={100}
          step="0.001"
          value={slo}
          onChange={(e) => setSlo(e.target.value)}
          className="w-full rounded-md border border-border-strong bg-bg-elevated px-3 py-2 text-sm text-fg outline-none focus:border-accent"
        />
      </label>

      {!valid ? (
        <p className="text-sm text-red">Enter a value between 0 and 100.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Per year", budget.perYear],
            ["Per 30-day month", budget.perMonth],
            ["Per week", budget.perWeek],
            ["Per day", budget.perDay],
          ].map(([label, seconds]) => (
            <div key={label as string} className="rounded-lg border border-border bg-bg-elevated p-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">
                {label}
              </p>
              <p className="font-mono text-sm text-accent-strong">{formatDuration(seconds as number)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
