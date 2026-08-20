import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { TableOfContents } from "@/components/content/TableOfContents";
import { ArchitecturePatternRenderer } from "./ArchitecturePatternRenderer";
import { getPatternTocEntries } from "./patternTocEntries";
import type { ArchitecturePattern } from "@/content/schema";

export function ArchitecturePatternLayout({
  pattern,
  prev,
  next,
}: {
  pattern: ArchitecturePattern;
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
}) {
  const tocEntries = getPatternTocEntries(pattern);

  return (
    <div className="mx-auto flex max-w-6xl gap-8 px-4 py-8 lg:px-8">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center gap-1.5 text-xs text-fg-subtle">
          <Link href="/architecture-studio" className="hover:text-fg">
            Architecture Studio
          </Link>
          <Icon name="ChevronRight" size={12} />
          <span>{pattern.title}</span>
        </div>

        <h1 className="mb-6 text-2xl font-bold tracking-tight text-fg lg:text-3xl">{pattern.title}</h1>

        <ArchitecturePatternRenderer pattern={pattern} />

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
