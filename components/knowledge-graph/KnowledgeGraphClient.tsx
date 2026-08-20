"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { KnowledgeGraph } from "@/lib/knowledge-graph";

const SIZE = 680;
const CENTER = SIZE / 2;
const RADIUS = 270;
const NODE_R = 9;

interface Positioned {
  id: string;
  label: string;
  icon: string;
  x: number;
  y: number;
}

// Rounded to 2dp so server- and client-rendered markup are byte-identical — raw
// Math.cos/sin output can differ in the last float digit between JS engine builds,
// which otherwise trips a React hydration mismatch.
function round(n: number): number {
  return Math.round(n * 100) / 100;
}

export function KnowledgeGraphClient({ graph }: { graph: KnowledgeGraph }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const positioned: Positioned[] = useMemo(() => {
    const n = graph.nodes.length;
    return graph.nodes.map((node, i) => {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      return {
        ...node,
        x: round(CENTER + RADIUS * Math.cos(angle)),
        y: round(CENTER + RADIUS * Math.sin(angle)),
      };
    });
  }, [graph.nodes]);

  const posById = useMemo(() => {
    const map = new Map<string, Positioned>();
    positioned.forEach((p) => map.set(p.id, p));
    return map;
  }, [positioned]);

  const connectedIds = useMemo(() => {
    if (!activeId) return null;
    const set = new Set<string>();
    for (const edge of graph.edges) {
      if (edge.source === activeId) set.add(edge.target);
      if (edge.target === activeId) set.add(edge.source);
    }
    return set;
  }, [activeId, graph.edges]);

  const activeEdges = useMemo(() => {
    if (!activeId) return [];
    return graph.edges.filter((e) => e.source === activeId || e.target === activeId);
  }, [activeId, graph.edges]);

  const activeNode = activeId ? posById.get(activeId) : undefined;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="overflow-x-auto rounded-xl border border-border bg-surface p-2">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto h-auto w-full max-w-2xl">
          {graph.edges.map((edge) => {
            const a = posById.get(edge.source);
            const b = posById.get(edge.target);
            if (!a || !b) return null;
            const isActiveEdge = activeId && (edge.source === activeId || edge.target === activeId);
            const dim = activeId && !isActiveEdge;
            return (
              <line
                key={`${edge.source}-${edge.target}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                strokeWidth={isActiveEdge ? 2 : 1}
                style={{
                  stroke: isActiveEdge ? "var(--accent)" : "var(--border-strong)",
                  opacity: dim ? 0.12 : isActiveEdge ? 0.9 : 0.4,
                }}
              />
            );
          })}

          {positioned.map((node) => {
            const isActive = node.id === activeId;
            const isConnected = connectedIds?.has(node.id);
            const dim = activeId && !isActive && !isConnected;
            return (
              <g
                key={node.id}
                onClick={() => setActiveId((cur) => (cur === node.id ? null : node.id))}
                className="cursor-pointer"
                style={{ opacity: dim ? 0.35 : 1 }}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isActive ? NODE_R + 3 : NODE_R}
                  strokeWidth={1.5}
                  style={{
                    fill: isActive || isConnected ? "var(--accent)" : "var(--surface-hover)",
                    stroke: isActive ? "var(--accent-strong)" : "var(--border-strong)",
                  }}
                />
                <text
                  x={node.x}
                  y={node.y + NODE_R + 14}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={isActive ? 600 : 400}
                  style={{ fill: isActive || isConnected ? "var(--fg)" : "var(--fg-subtle)" }}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        {!activeNode ? (
          <div className="text-sm text-fg-subtle">
            <p className="mb-2 font-medium text-fg">Click any technology</p>
            <p>
              Edges are derived from each chapter&apos;s actual &quot;Related Concepts&quot; links —
              not a hardcoded diagram. Click a node to see exactly what connects to it and why.
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-muted text-accent-strong">
                <Icon name={activeNode.icon} size={16} />
              </span>
              <h3 className="text-sm font-semibold text-fg">{activeNode.label}</h3>
            </div>
            <Link
              href={`/${activeNode.id}`}
              className="mb-4 flex items-center gap-1 text-xs text-accent hover:text-accent-strong"
            >
              Open chapter <Icon name="ArrowUpRight" size={11} />
            </Link>

            {activeEdges.length === 0 ? (
              <p className="text-xs text-fg-subtle">No cross-links recorded for this chapter yet.</p>
            ) : (
              <div className="space-y-3">
                {activeEdges.map((edge) => {
                  const otherId = edge.source === activeId ? edge.target : edge.source;
                  const other = posById.get(otherId);
                  if (!other) return null;
                  return (
                    <div key={otherId} className="rounded-lg border border-border bg-bg-elevated p-3">
                      <Link
                        href={`/${other.id}`}
                        className="mb-1 flex items-center gap-1.5 text-sm font-medium text-fg hover:text-accent-strong"
                      >
                        <Icon name={other.icon} size={13} />
                        {other.label}
                      </Link>
                      <ul className="space-y-0.5 text-xs text-fg-subtle">
                        {edge.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
