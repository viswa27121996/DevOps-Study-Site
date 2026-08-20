import { notFound } from "next/navigation";
import { ChapterLayout } from "@/components/content/ChapterLayout";
import { getAllChapterParams, getCategory, getChapter, getChaptersForCategory } from "@/lib/content-registry";

export function generateStaticParams() {
  return getAllChapterParams();
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ category: string; chapter: string }>;
}) {
  const { category: categoryId, chapter: chapterSlug } = await params;
  const category = getCategory(categoryId);
  const chapter = getChapter(categoryId, chapterSlug);
  if (!category || !chapter) notFound();

  const siblings = getChaptersForCategory(categoryId);
  const index = siblings.findIndex((c) => c.slug === chapterSlug);
  const prevChapter = index > 0 ? siblings[index - 1] : undefined;
  const nextChapter = index < siblings.length - 1 ? siblings[index + 1] : undefined;

  return (
    <ChapterLayout
      chapter={chapter}
      category={category}
      prev={prevChapter ? { title: prevChapter.title, href: `/${categoryId}/${prevChapter.slug}` } : undefined}
      next={nextChapter ? { title: nextChapter.title, href: `/${categoryId}/${nextChapter.slug}` } : undefined}
    />
  );
}
