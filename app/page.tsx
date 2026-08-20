import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { CategoryCard } from "@/components/dashboard/CategoryCard";
import { getCategories } from "@/lib/content-registry";
import { specialSections } from "@/content/categories";

export default function DashboardPage() {
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8 lg:py-14">
      <div className="mb-10 max-w-2xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">
          Personal Knowledge System
        </p>
        <h1 className="mb-3 text-3xl font-bold tracking-tight text-fg lg:text-4xl">
          DevOps &amp; SRE Engineering Journey
        </h1>
        <p className="text-base leading-relaxed text-fg-muted">
          From Linux fundamentals to production-grade cloud infrastructure, Kubernetes, CI/CD,
          observability, and Site Reliability Engineering — built to be understood, visualized,
          practiced, troubleshot, and recalled in under a minute before an interview.
        </p>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-fg-subtle">Chapters</h2>
      </div>
      <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <CategoryCard key={cat.id} category={cat} />
        ))}
      </div>

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-fg-subtle">Systems</h2>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {specialSections.map((s) => (
          <Link
            key={s.id}
            href={s.href}
            className="group flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-hover"
          >
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-violet/10 text-violet">
              <Icon name={s.icon} size={18} />
            </span>
            <h3 className="mb-1 text-sm font-semibold text-fg">{s.label}</h3>
            <p className="text-xs leading-relaxed text-fg-subtle">{s.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
