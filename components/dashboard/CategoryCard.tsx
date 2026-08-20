"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useProgress } from "@/lib/progress/useProgress";
import { getCategoryProgress } from "@/lib/progress/aggregate";
import type { Category } from "@/content/schema";

export function CategoryCard({ category }: { category: Category }) {
  const progress = useProgress();
  const catProgress = getCategoryProgress(category.id, progress);

  return (
    <Link
      href={`/${category.id}`}
      className="group relative flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-hover"
    >
      {category.status === "coming-soon" && (
        <span className="absolute right-4 top-4 rounded-full border border-border-strong px-2 py-0.5 text-[10px] uppercase tracking-wide text-fg-subtle">
          Coming soon
        </span>
      )}
      <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-muted text-accent-strong">
        <Icon name={category.icon} size={18} />
      </span>
      <h3 className="mb-1 text-sm font-semibold text-fg">{category.label}</h3>
      <p className="mb-4 flex-1 text-xs leading-relaxed text-fg-subtle">{category.description}</p>
      {catProgress.hasContent ? (
        <ProgressBar pct={catProgress.pct} size="sm" />
      ) : (
        <div className="h-1.5 w-full rounded-full bg-surface-hover" />
      )}
    </Link>
  );
}
