import { Icon } from "@/components/ui/Icon";

export function ComingSoon({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center lg:px-8">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-muted text-accent-strong">
        <Icon name={icon} size={26} />
      </span>
      <h1 className="mb-3 text-2xl font-bold tracking-tight text-fg">{title}</h1>
      <p className="mb-4 text-sm leading-relaxed text-fg-muted">{description}</p>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1 text-xs uppercase tracking-wide text-fg-subtle">
        <Icon name="Hourglass" size={12} /> Coming in a later phase
      </span>
    </div>
  );
}
