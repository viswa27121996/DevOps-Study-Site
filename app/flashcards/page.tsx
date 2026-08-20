import { Flashcard } from "@/components/content/Flashcard";
import { getAllFlashcards } from "@/lib/content-registry";
import { Icon } from "@/components/ui/Icon";

export default function FlashcardsPage() {
  const cards = getAllFlashcards();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet/10 text-violet">
          <Icon name="Layers" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Flashcards</h1>
          <p className="text-sm text-fg-muted">
            {cards.length} card{cards.length === 1 ? "" : "s"} across every written chapter. Flip,
            mark know/revise — progress is saved locally in your browser.
          </p>
        </div>
      </div>

      {cards.length === 0 ? (
        <p className="text-sm text-fg-subtle">
          No flashcards yet — they&apos;ll appear here as more chapters are written.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.cardId}>
              <p className="mb-1.5 text-[11px] uppercase tracking-wide text-fg-subtle">
                {c.chapterTitle}
              </p>
              <Flashcard chapterId={c.chapterId} card={c} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
