import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { LabCard } from "@/components/content/LabCard";
import { getAllLabs } from "@/lib/content-registry";

export default function LabNotebookPage() {
  const labs = getAllLabs();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet/10 text-violet">
          <Icon name="FlaskConical" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Lab Notebook</h1>
          <p className="text-sm text-fg-muted">
            {labs.length} hands-on labs pulled from every chapter — objective, prerequisites,
            steps, challenge, and solution.
          </p>
        </div>
      </div>

      {labs.length === 0 ? (
        <p className="text-sm text-fg-subtle">No labs yet — they appear here as chapters are written.</p>
      ) : (
        <div className="space-y-8">
          {labs.map((l) => (
            <div key={l.chapterId}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-fg">{l.chapterTitle}</h2>
                <Link
                  href={`/${l.categoryId}/${l.slug}#lab`}
                  className="flex items-center gap-1 text-xs text-accent hover:text-accent-strong"
                >
                  Full chapter <Icon name="ArrowUpRight" size={12} />
                </Link>
              </div>
              <LabCard lab={l.lab} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
