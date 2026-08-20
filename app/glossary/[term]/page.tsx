import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { getAllGlossaryParams, getGlossaryTerm } from "@/lib/content-registry";

export function generateStaticParams() {
  return getAllGlossaryParams();
}

export default async function GlossaryTermPage({
  params,
}: {
  params: Promise<{ term: string }>;
}) {
  const { term: termId } = await params;
  const term = getGlossaryTerm(termId);
  if (!term) notFound();

  const related = (term.relatedIds ?? [])
    .map((id) => getGlossaryTerm(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 lg:px-8">
      <Link href="/glossary" className="mb-6 flex items-center gap-1.5 text-xs text-fg-subtle hover:text-fg">
        <Icon name="ArrowLeft" size={13} /> Back to glossary
      </Link>
      <h1 className="mb-3 text-2xl font-bold tracking-tight text-fg">{term.term}</h1>
      <p className="mb-6 text-sm leading-relaxed text-fg-muted">{term.definition}</p>

      {related.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Related terms
          </p>
          <div className="flex flex-wrap gap-2">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/glossary/${r.id}`}
                className="rounded-full border border-border-strong bg-surface px-3 py-1.5 text-xs text-fg-muted hover:border-accent/60 hover:text-accent-strong"
              >
                {r.term}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
