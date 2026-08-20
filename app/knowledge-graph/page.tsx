import { Icon } from "@/components/ui/Icon";
import { KnowledgeGraphClient } from "@/components/knowledge-graph/KnowledgeGraphClient";
import { buildKnowledgeGraph } from "@/lib/knowledge-graph";

export default function KnowledgeGraphPage() {
  const graph = buildKnowledgeGraph();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="Waypoints" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Knowledge Graph</h1>
          <p className="text-sm text-fg-muted">
            {graph.nodes.length} chapters, {graph.edges.length} cross-links — built from each
            chapter&apos;s real &quot;Related Concepts&quot; section, not a hardcoded diagram.
          </p>
        </div>
      </div>

      <KnowledgeGraphClient graph={graph} />
    </div>
  );
}
