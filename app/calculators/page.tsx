import { Icon } from "@/components/ui/Icon";
import { AvailabilityCalculator } from "@/components/calculators/AvailabilityCalculator";
import { ErrorBudgetCalculator } from "@/components/calculators/ErrorBudgetCalculator";
import { LatencyPercentileCard } from "@/components/calculators/LatencyPercentileCard";

export default function CalculatorsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="Calculator" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">SRE Calculators</h1>
          <p className="text-sm text-fg-muted">
            The math behind SLIs, SLOs, and error budgets — computed, not memorized.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <AvailabilityCalculator />
        <ErrorBudgetCalculator />
        <LatencyPercentileCard />
      </div>
    </div>
  );
}
