import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { getDecisionTrees } from "@/lib/content-registry";

export default function DecisionTreesPage() {
  const trees = getDecisionTrees();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="GitFork" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Troubleshooting Decision Trees</h1>
          <p className="text-sm text-fg-muted">
            Click through a branching diagnosis instead of reading a wall of text — pick the
            symptom, answer each question, land on a concrete conclusion.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {trees.map((t) => (
          <Link
            key={t.id}
            href={`/decision-trees/${t.slug}`}
            className="group flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-hover"
          >
            <h3 className="mb-1 flex items-center justify-between text-sm font-semibold text-fg">
              {t.title}
              <Icon
                name="ArrowUpRight"
                size={14}
                className="shrink-0 text-fg-subtle group-hover:text-accent-strong"
              />
            </h3>
            <p className="text-xs leading-relaxed text-fg-subtle">{t.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
