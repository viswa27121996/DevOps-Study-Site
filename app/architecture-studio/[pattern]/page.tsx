import { notFound } from "next/navigation";
import { ArchitecturePatternLayout } from "@/components/architecture-studio/ArchitecturePatternLayout";
import {
  getAllArchitecturePatternParams,
  getArchitecturePattern,
  getArchitecturePatterns,
} from "@/lib/content-registry";

export function generateStaticParams() {
  return getAllArchitecturePatternParams();
}

export default async function ArchitecturePatternPage({
  params,
}: {
  params: Promise<{ pattern: string }>;
}) {
  const { pattern: slug } = await params;
  const pattern = getArchitecturePattern(slug);
  if (!pattern) notFound();

  const all = getArchitecturePatterns();
  const index = all.findIndex((p) => p.slug === slug);
  const prev = index > 0 ? all[index - 1] : undefined;
  const next = index < all.length - 1 ? all[index + 1] : undefined;

  return (
    <ArchitecturePatternLayout
      pattern={pattern}
      prev={prev ? { title: prev.title, href: `/architecture-studio/${prev.slug}` } : undefined}
      next={next ? { title: next.title, href: `/architecture-studio/${next.slug}` } : undefined}
    />
  );
}
