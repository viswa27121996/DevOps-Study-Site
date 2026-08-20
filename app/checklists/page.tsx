import { Icon } from "@/components/ui/Icon";
import { ChecklistCard } from "@/components/checklists/ChecklistCard";
import { getChecklists } from "@/lib/content-registry";

export default function ChecklistsPage() {
  const checklists = getChecklists();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="ClipboardCheck" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Production Checklists</h1>
          <p className="text-sm text-fg-muted">
            {checklists.length} checklists for shipping, running, and recovering production
            systems. Progress is saved locally in your browser.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {checklists.map((c) => (
          <ChecklistCard key={c.id} checklist={c} />
        ))}
      </div>
    </div>
  );
}
