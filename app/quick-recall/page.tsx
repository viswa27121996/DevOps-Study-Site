import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { getAllQuickRecall } from "@/lib/content-registry";

export default function QuickRecallPage() {
  const notes = getAllQuickRecall();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="Zap" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Quick Recall</h1>
          <p className="text-sm text-fg-muted">
            30-second recall notes for every concept — read this section before walking into an
            interview.
          </p>
        </div>
      </div>

      {notes.length === 0 ? (
        <p className="text-sm text-fg-subtle">Nothing yet — quick recall notes appear as chapters are written.</p>
      ) : (
        <div className="space-y-5">
          {notes.map((n) => (
            <div key={n.chapterId} className="rounded-xl border border-border bg-surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-fg">{n.chapterTitle}</h2>
                <Link
                  href={`/${n.categoryId}/${n.slug}`}
                  className="flex items-center gap-1 text-xs text-accent hover:text-accent-strong"
                >
                  Full chapter <Icon name="ArrowUpRight" size={12} />
                </Link>
              </div>
              <pre className="overflow-x-auto rounded-lg bg-code-bg p-4 text-xs leading-relaxed text-fg">
                <code>{n.quickRecall}</code>
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
