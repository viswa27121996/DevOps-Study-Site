import { Markdown } from "./Markdown";

export function ConceptCard({
  id,
  emoji,
  title,
  children,
}: {
  id?: string;
  emoji: string;
  title: string;
  children: string;
}) {
  return (
    <section id={id} className="mb-8 scroll-mt-24">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-fg">
        <span aria-hidden>{emoji}</span>
        {title}
      </h2>
      <Markdown>{children}</Markdown>
    </section>
  );
}
