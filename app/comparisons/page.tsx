import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ComparisonTable } from "@/components/content/ComparisonTable";
import { getAllComparisons } from "@/lib/content-registry";

export default function ComparisonsPage() {
  const comparisons = getAllComparisons();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="Columns3" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Comparisons</h1>
          <p className="text-sm text-fg-muted">
            {comparisons.length} head-to-head comparisons pulled from every chapter — purpose,
            tradeoffs, and when to use which.
          </p>
        </div>
      </div>

      {comparisons.length === 0 ? (
        <p className="text-sm text-fg-subtle">No comparisons yet.</p>
      ) : (
        <div className="space-y-8">
          {comparisons.map((c) => (
            <div key={`${c.chapterId}:${c.id}`}>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-wide text-fg-subtle">{c.chapterTitle}</p>
                <Link
                  href={c.href}
                  className="flex items-center gap-1 text-xs text-accent hover:text-accent-strong"
                >
                  Full chapter <Icon name="ArrowUpRight" size={11} />
                </Link>
              </div>
              <ComparisonTable data={c} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
