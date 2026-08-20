import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ChapterRenderer } from "./ChapterRenderer";
import { TableOfContents } from "./TableOfContents";
import { CompleteToggle } from "./CompleteToggle";
import { getTocEntries } from "./tocEntries";
import type { Chapter, Category } from "@/content/schema";

export function ChapterLayout({
  chapter,
  category,
  prev,
  next,
}: {
  chapter: Chapter;
  category: Category;
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
}) {
  const tocEntries = getTocEntries(chapter);

  return (
    <div className="mx-auto flex max-w-6xl gap-8 px-4 py-8 lg:px-8">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center gap-1.5 text-xs text-fg-subtle">
          <Link href={`/${category.id}`} className="hover:text-fg">
            {category.label}
          </Link>
          <Icon name="ChevronRight" size={12} />
          <span>{chapter.title}</span>
        </div>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="mb-2 text-2xl font-bold tracking-tight text-fg lg:text-3xl">{chapter.title}</h1>
            <p className="max-w-2xl text-sm text-fg-muted">{chapter.description}</p>
          </div>
          <CompleteToggle chapterId={chapter.id} />
        </div>

        <ChapterRenderer chapter={chapter} />

        {(prev || next) && (
          <div className="mt-10 flex items-center justify-between border-t border-border pt-6">
            {prev ? (
              <Link href={prev.href} className="flex items-center gap-2 text-sm text-fg-muted hover:text-fg">
                <Icon name="ArrowLeft" size={15} />
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={next.href} className="flex items-center gap-2 text-sm text-fg-muted hover:text-fg">
                {next.title}
                <Icon name="ArrowRight" size={15} />
              </Link>
            ) : (
              <span />
            )}
          </div>
        )}
      </div>

      <TableOfContents entries={tocEntries} />
    </div>
  );
}
