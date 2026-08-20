import { Icon } from "@/components/ui/Icon";
import { GlossaryList } from "@/components/glossary/GlossaryList";
import { getGlossaryTerms } from "@/lib/content-registry";

export default function GlossaryPage() {
  const terms = getGlossaryTerms();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="BookOpen" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Glossary</h1>
          <p className="text-sm text-fg-muted">{terms.length} terms and growing.</p>
        </div>
      </div>
      <GlossaryList terms={terms} />
    </div>
  );
}
