const ROWS = [
  { label: "p50 (median)", meaning: "Half of requests are faster than this, half slower.", note: "A good 'typical experience' number — but hides tail latency entirely." },
  { label: "p90", meaning: "90% of requests are faster than this.", note: "The slowest 10% of requests are worse than this value." },
  { label: "p95", meaning: "95% of requests are faster than this.", note: "A common SLO target — balances realism with ignoring extreme outliers." },
  { label: "p99", meaning: "99% of requests are faster than this.", note: "At real traffic volumes this is still a lot of unhappy requests — e.g. 10,000 req/s means 100 req/s are slower than p99." },
  { label: "p99.9", meaning: "99.9% of requests are faster than this.", note: "Tail latency — often dominated by GC pauses, cold caches, or retries, not 'normal' processing time." },
];

export function LatencyPercentileCard() {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <h3 className="mb-1 text-sm font-semibold text-fg">Latency Percentiles</h3>
      <p className="mb-4 text-xs text-fg-subtle">
        Why averages lie: a single slow request barely moves an average, but it&apos;s the whole
        story at p99.
      </p>
      <div className="space-y-2">
        {ROWS.map((r) => (
          <div key={r.label} className="rounded-lg border border-border bg-bg-elevated p-3 text-sm">
            <div className="mb-1 flex items-baseline gap-2">
              <span className="font-mono font-semibold text-accent-strong">{r.label}</span>
              <span className="text-fg-muted">{r.meaning}</span>
            </div>
            <p className="text-xs text-fg-subtle">{r.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
