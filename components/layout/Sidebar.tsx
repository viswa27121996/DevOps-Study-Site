"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useProgress } from "@/lib/progress/useProgress";
import { getCategoryProgress } from "@/lib/progress/aggregate";
import type { Category } from "@/content/schema";
import type { SpecialSection } from "@/content/categories";

export function Sidebar({
  categories,
  specialSections,
  onNavigate,
}: {
  categories: Category[];
  specialSections: SpecialSection[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const progress = useProgress();

  return (
    <nav className="flex h-full flex-col overflow-y-auto px-3 py-4">
      <Link
        href="/"
        onClick={onNavigate}
        className="mb-5 flex items-center gap-2 px-2 text-sm font-semibold tracking-tight text-fg"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-accent to-violet text-bg">
          <Icon name="Terminal" size={16} strokeWidth={2.5} />
        </span>
        DevOps &amp; SRE Journey
      </Link>

      <Link
        href="/"
        onClick={onNavigate}
        className={clsx(
          "mb-4 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium",
          pathname === "/" ? "bg-surface text-fg" : "text-fg-muted hover:bg-surface hover:text-fg",
        )}
      >
        <Icon name="Home" size={15} />
        Dashboard
      </Link>

      <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
        Chapters
      </div>
      <ul className="mb-5 space-y-0.5">
        {categories.map((cat) => {
          const active = pathname.startsWith(`/${cat.id}`);
          const catProgress = getCategoryProgress(cat.id, progress);
          return (
            <li key={cat.id}>
              <Link
                href={`/${cat.id}`}
                onClick={onNavigate}
                className={clsx(
                  "group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                  active ? "bg-surface text-fg" : "text-fg-muted hover:bg-surface hover:text-fg",
                )}
              >
                <Icon name={cat.icon} size={15} className="shrink-0" />
                <span className="flex-1 truncate">{cat.label}</span>
                {cat.status === "coming-soon" ? (
                  <span className="rounded-full border border-border-strong px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-fg-subtle">
                    soon
                  </span>
                ) : (
                  catProgress.hasContent && (
                    <span className="w-8 shrink-0 font-mono text-[10px] text-fg-subtle">
                      {catProgress.pct}%
                    </span>
                  )
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
        Systems
      </div>
      <ul className="space-y-0.5">
        {specialSections.map((s) => {
          const active = pathname.startsWith(s.href);
          return (
            <li key={s.id}>
              <Link
                href={s.href}
                onClick={onNavigate}
                className={clsx(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                  active ? "bg-surface text-fg" : "text-fg-muted hover:bg-surface hover:text-fg",
                )}
              >
                <Icon name={s.icon} size={15} className="shrink-0" />
                <span className="truncate">{s.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-4">
        <div className="rounded-lg border border-border bg-surface/60 p-3">
          <ProgressBar
            pct={Math.round(
              (Object.values(progress.chapters).filter((c) => c.completed).length /
                Math.max(1, categories.filter((c) => c.status === "available").length)) *
                100,
            )}
            label="Overall progress"
            size="sm"
          />
        </div>
      </div>
    </nav>
  );
}
