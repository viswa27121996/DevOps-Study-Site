import { Icon } from "@/components/ui/Icon";
import { WarRoomList } from "@/components/war-room/WarRoomList";
import { getAllTroubleshootingScenarios } from "@/lib/content-registry";

export default function ProductionWarRoomPage() {
  const scenarios = getAllTroubleshootingScenarios();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red/10 text-red">
          <Icon name="Siren" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Production War Room</h1>
          <p className="text-sm text-fg-muted">
            {scenarios.length} simulated production incidents across every chapter — symptoms,
            causes, commands, root cause, fix, and prevention.
          </p>
        </div>
      </div>

      {scenarios.length === 0 ? (
        <p className="text-sm text-fg-subtle">No incidents yet — they appear here as chapters are written.</p>
      ) : (
        <WarRoomList scenarios={scenarios} />
      )}
    </div>
  );
}
