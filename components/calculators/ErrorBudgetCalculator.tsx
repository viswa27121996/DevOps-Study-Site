"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { calculateErrorBudget } from "@/lib/sre-math";

export function ErrorBudgetCalculator() {
  const [slo, setSlo] = useState("99.9");
  const [totalEvents, setTotalEvents] = useState("1000000");
  const [failedEvents, setFailedEvents] = useState("1200");

  const sloNum = Number(slo);
  const totalNum = Number(totalEvents);
  const failedNum = Number(failedEvents);
  const valid =
    !Number.isNaN(sloNum) &&
    sloNum >= 0 &&
    sloNum <= 100 &&
    !Number.isNaN(totalNum) &&
    totalNum > 0 &&
    !Number.isNaN(failedNum) &&
    failedNum >= 0;

  const result = useMemo(
    () => (valid ? calculateErrorBudget(sloNum, totalNum, failedNum) : null),
    [valid, sloNum, totalNum, failedNum],
  );

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h3 className="mb-1 text-sm font-semibold text-fg">Error Budget Calculator</h3>
      <p className="mb-4 text-xs text-fg-subtle">
        Given an SLO and observed traffic/failures over a window, how much error budget is left?
      </p>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            SLO target (%)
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
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Total requests (window)
          </span>
          <input
            type="number"
            min={1}
            value={totalEvents}
            onChange={(e) => setTotalEvents(e.target.value)}
            className="w-full rounded-md border border-border-strong bg-bg-elevated px-3 py-2 text-sm text-fg outline-none focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Failed requests (window)
          </span>
          <input
            type="number"
            min={0}
            value={failedEvents}
            onChange={(e) => setFailedEvents(e.target.value)}
            className="w-full rounded-md border border-border-strong bg-bg-elevated px-3 py-2 text-sm text-fg outline-none focus:border-accent"
          />
        </label>
      </div>

      {!valid || !result ? (
        <p className="text-sm text-red">Enter a valid SLO (0-100), total requests (&gt;0), and failed requests.</p>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border bg-bg-elevated p-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">Actual SLI</p>
              <p className="font-mono text-sm text-fg">{result.sli.toFixed(4)}%</p>
            </div>
            <div className="rounded-lg border border-border bg-bg-elevated p-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">Budget (events)</p>
              <p className="font-mono text-sm text-fg">{result.totalBudgetEvents.toFixed(1)}</p>
            </div>
            <div className="rounded-lg border border-border bg-bg-elevated p-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">Consumed</p>
              <p className="font-mono text-sm text-fg">{result.consumedEvents.toFixed(0)}</p>
            </div>
            <div className="rounded-lg border border-border bg-bg-elevated p-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-fg-subtle">Remaining</p>
              <p className="font-mono text-sm text-fg">{result.remainingEvents.toFixed(1)}</p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-fg-muted">Error budget consumed</span>
              <span className="font-mono text-fg-subtle">
                {Math.min(100, result.consumedPercent).toFixed(1)}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className={clsx(
                  "h-full rounded-full transition-[width] duration-300",
                  result.breached ? "bg-red" : result.consumedPercent > 75 ? "bg-yellow" : "bg-green",
                )}
                style={{ width: `${Math.min(100, result.consumedPercent)}%` }}
              />
            </div>
            {result.breached && (
              <p className="mt-2 text-xs font-medium text-red">
                SLO breached — failures exceeded the allowed error budget for this window.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
