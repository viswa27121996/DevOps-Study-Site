import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { getArchitecturePatterns } from "@/lib/content-registry";
import type { ArchitecturePattern } from "@/content/schema";

const GROUP_LABELS: Record<ArchitecturePattern["group"], string> = {
  infrastructure: "Infrastructure Architectures",
  "deployment-strategy": "Deployment Strategies",
  resilience: "Resilience & Disaster Recovery",
};

const GROUP_ORDER: ArchitecturePattern["group"][] = [
  "infrastructure",
  "deployment-strategy",
  "resilience",
];

export default function ArchitectureStudioPage() {
  const patterns = getArchitecturePatterns();

  if (patterns.length === 0) {
    return (
      <ComingSoon
        icon="Building2"
        title="Architecture Studio"
        description="Explore production architecture patterns end to end — component flow, network flow, scaling, and disaster recovery. Content is being written."
      />
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 lg:px-8">
      <div className="mb-10 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="Building2" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Architecture Studio</h1>
          <p className="text-sm text-fg-muted">
            {patterns.length} production architecture patterns — components, data flow, failure
            points, scaling, security, monitoring, cost, and recovery strategy.
          </p>
        </div>
      </div>

      {GROUP_ORDER.map((group) => {
        const items = patterns.filter((p) => p.group === group);
        if (items.length === 0) return null;
        return (
          <div key={group} className="mb-10">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-fg-subtle">
              {GROUP_LABELS[group]}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <Link
                  key={p.id}
                  href={`/architecture-studio/${p.slug}`}
                  className="group flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-hover"
                >
                  <h3 className="mb-2 flex items-center justify-between text-sm font-semibold text-fg">
                    {p.title}
                    <Icon
                      name="ArrowUpRight"
                      size={14}
                      className="shrink-0 text-fg-subtle group-hover:text-accent-strong"
                    />
                  </h3>
                  <p className="line-clamp-3 text-xs leading-relaxed text-fg-subtle">{p.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
