import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import {
  getAllCategoryParams,
  getCategory,
  getChaptersForCategory,
} from "@/lib/content-registry";

export function generateStaticParams() {
  return getAllCategoryParams();
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) notFound();

  const chapters = getChaptersForCategory(categoryId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name={category.icon} size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">{category.label}</h1>
          <p className="text-sm text-fg-muted">{category.description}</p>
        </div>
      </div>

      {chapters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-surface/50 p-10 text-center">
          <Icon name="Hourglass" size={28} className="mx-auto mb-3 text-fg-subtle" />
          <p className="mb-1 font-medium text-fg">Content coming in a later phase</p>
          <p className="mx-auto max-w-sm text-sm text-fg-subtle">
            This chapter is planned but not written yet. Check the Linux chapter to see the full
            page template this section will eventually follow.
          </p>
          <Link
            href="/linux/fundamentals"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-strong"
          >
            View Linux Fundamentals <Icon name="ArrowUpRight" size={14} />
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <Link
                href={`/${category.id}/${chapter.slug}`}
                className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong hover:bg-surface-hover"
              >
                <div>
                  <p className="text-sm font-semibold text-fg">{chapter.title}</p>
                  <p className="text-xs text-fg-subtle">{chapter.description}</p>
                </div>
                <Icon name="ChevronRight" size={16} className="shrink-0 text-fg-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
