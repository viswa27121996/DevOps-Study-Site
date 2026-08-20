"use client";

import { useEffect, useId, useRef, useState } from "react";

export function MermaidDiagram({ code, caption }: { code: string; caption?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("mermaid").then(async (mod) => {
      const mermaid = mod.default;
      mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "strict" });
      try {
        const { svg } = await mermaid.render(`mermaid-${id}`, code);
        if (!cancelled && ref.current) ref.current.innerHTML = svg;
      } catch {
        if (!cancelled) setError("Diagram could not be rendered.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [code, id]);

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      {error ? (
        <p className="text-sm text-red">{error}</p>
      ) : (
        <div ref={ref} className="overflow-x-auto [&_svg]:mx-auto" />
      )}
      {caption && <p className="mt-3 text-xs text-fg-subtle">{caption}</p>}
    </div>
  );
}
