"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { getAllCommands } from "@/lib/content-registry";
import type { Category } from "@/content/schema";

type CommandRow = ReturnType<typeof getAllCommands>[number];

export function CheatSheetList({
  commands,
  categories,
}: {
  commands: CommandRow[];
  categories: Category[];
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const availableCategories = categories.filter((c) =>
    commands.some((cmd) => cmd.categoryId === c.id),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter((cmd) => {
      if (categoryFilter !== "all" && cmd.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        cmd.command.toLowerCase().includes(q) ||
        cmd.syntax.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q)
      );
    });
  }, [commands, query, categoryFilter]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 sm:max-w-sm">
          <Icon name="Search" size={15} className="text-fg-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter commands…"
            className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
        >
          <option value="all">All chapters</option>
          {availableCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <p className="mb-3 text-xs text-fg-subtle">
        {filtered.length} of {commands.length} commands
      </p>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="sticky top-0 bg-bg-elevated">
            <tr className="border-b border-border">
              <th className="px-4 py-2.5 font-semibold text-fg-subtle">Command</th>
              <th className="px-4 py-2.5 font-semibold text-fg-subtle">Description</th>
              <th className="px-4 py-2.5 font-semibold text-fg-subtle">Chapter</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((cmd) => (
              <tr key={`${cmd.chapterId}:${cmd.id}`} className="border-b border-border last:border-0 hover:bg-surface-hover">
                <td className="whitespace-nowrap px-4 py-2.5 align-top">
                  <code className="rounded bg-code-bg px-1.5 py-0.5 text-xs font-semibold text-accent-strong">
                    {cmd.command}
                  </code>
                </td>
                <td className="px-4 py-2.5 align-top text-fg-muted">{cmd.description}</td>
                <td className="whitespace-nowrap px-4 py-2.5 align-top">
                  <Link
                    href={cmd.href}
                    className="flex items-center gap-1 text-xs text-accent hover:text-accent-strong"
                  >
                    {cmd.chapterTitle} <Icon name="ArrowUpRight" size={11} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="p-6 text-center text-sm text-fg-subtle">No commands match &quot;{query}&quot;.</p>
        )}
      </div>
    </div>
  );
}
