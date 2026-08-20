"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import type { DiagramNode } from "@/content/schema";

export function FlowDiagram({
  nodes,
  direction = "vertical",
  caption,
}: {
  nodes: DiagramNode[];
  direction?: "vertical" | "horizontal";
  caption?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const isVertical = direction === "vertical";

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div
        className={
          isVertical
            ? "flex flex-col items-stretch gap-1"
            : "flex items-stretch gap-1 overflow-x-auto pb-2"
        }
      >
        {nodes.map((node, i) => (
          <div key={node.id} className={isVertical ? "flex flex-col items-stretch" : "flex items-center"}>
            <motion.button
              type="button"
              onClick={() => setActiveId((cur) => (cur === node.id ? null : node.id))}
              initial={{ opacity: 0, y: isVertical ? -6 : 0, x: isVertical ? 0 : -6 }}
              whileInView={{ opacity: 1, y: 0, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
              className={`min-w-[9rem] shrink-0 rounded-lg border px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                activeId === node.id
                  ? "border-accent bg-accent-muted text-accent-strong"
                  : "border-border-strong bg-bg-elevated text-fg hover:border-accent/60"
              }`}
            >
              {node.label}
            </motion.button>
            {i < nodes.length - 1 &&
              (isVertical ? (
                <div className="flex justify-start pl-6 py-1 text-fg-subtle">
                  <Icon name="ArrowDown" size={16} />
                </div>
              ) : (
                <div className="flex items-center px-1 text-fg-subtle">
                  <Icon name="ArrowRight" size={16} />
                </div>
              ))}
          </div>
        ))}
      </div>
      {activeId && (
        <div className="mt-4 rounded-lg border border-border bg-bg-elevated p-3 text-sm text-fg-muted">
          {nodes.find((n) => n.id === activeId)?.description ?? "No further detail available."}
        </div>
      )}
      {caption && <p className="mt-3 text-xs text-fg-subtle">{caption}</p>}
    </div>
  );
}
