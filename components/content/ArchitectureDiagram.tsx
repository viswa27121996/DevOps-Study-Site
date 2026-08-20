import { FlowDiagram } from "./FlowDiagram";
import { MermaidDiagram } from "./MermaidDiagram";
import type { DiagramSpec } from "@/content/schema";

export function ArchitectureDiagram({ spec }: { spec: DiagramSpec }) {
  if (spec.type === "mermaid" && spec.mermaidCode) {
    return <MermaidDiagram code={spec.mermaidCode} caption={spec.caption} />;
  }
  return (
    <FlowDiagram nodes={spec.nodes ?? []} direction={spec.direction} caption={spec.caption} />
  );
}
