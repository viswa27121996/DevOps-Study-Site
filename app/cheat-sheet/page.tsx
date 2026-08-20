import { Icon } from "@/components/ui/Icon";
import { CheatSheetList } from "@/components/cheat-sheet/CheatSheetList";
import { getAllCommands, getCategories } from "@/lib/content-registry";

export default function CheatSheetPage() {
  const commands = getAllCommands();
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="ScrollText" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Command Cheat Sheet</h1>
          <p className="text-sm text-fg-muted">
            {commands.length} commands across every chapter, in one dense, searchable list — click
            a chapter link for the full syntax/example/mistake/interview breakdown.
          </p>
        </div>
      </div>

      {commands.length === 0 ? (
        <p className="text-sm text-fg-subtle">No commands yet.</p>
      ) : (
        <CheatSheetList commands={commands} categories={categories} />
      )}
    </div>
  );
}
