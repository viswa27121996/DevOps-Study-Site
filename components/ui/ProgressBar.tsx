import clsx from "clsx";

export function ProgressBar({
  pct,
  label,
  size = "md",
}: {
  pct: number;
  label?: string;
  size?: "sm" | "md";
}) {
  const clamped = Math.min(100, Math.max(0, pct));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-fg-muted">{label}</span>
          <span className="font-mono text-fg-subtle">{clamped}%</span>
        </div>
      )}
      <div
        className={clsx(
          "w-full overflow-hidden rounded-full bg-surface-hover",
          size === "sm" ? "h-1.5" : "h-2",
        )}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-violet transition-[width] duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
