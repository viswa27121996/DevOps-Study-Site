import { allChapters, getCategories } from "@/lib/content-registry";

export interface GraphNode {
  id: string;
  label: string;
  icon: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  /** Human-readable reasons this edge exists, e.g. "Kubernetes Fundamentals links to Docker Fundamentals". */
  reasons: string[];
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

function categoryIdFromHref(href: string): string | undefined {
  return href.split("/").filter(Boolean)[0];
}

export function buildKnowledgeGraph(): KnowledgeGraph {
  const categories = getCategories();
  const categoryIds = new Set(categories.map((c) => c.id));

  const nodes: GraphNode[] = categories.map((c) => ({ id: c.id, label: c.label, icon: c.icon }));

  const edgeMap = new Map<string, GraphEdge>();

  function addEdge(a: string, b: string, reason: string) {
    if (a === b) return;
    const key = [a, b].sort().join("::");
    const existing = edgeMap.get(key);
    if (existing) {
      if (!existing.reasons.includes(reason)) existing.reasons.push(reason);
      return;
    }
    edgeMap.set(key, { source: a, target: b, reasons: [reason] });
  }

  for (const chapter of allChapters) {
    for (const rc of chapter.relatedConcepts ?? []) {
      const targetCategory = categoryIdFromHref(rc.href);
      if (!targetCategory || !categoryIds.has(targetCategory)) continue;
      addEdge(chapter.categoryId, targetCategory, `${chapter.title} links to ${rc.label}`);
    }
  }

  return { nodes, edges: [...edgeMap.values()] };
}
