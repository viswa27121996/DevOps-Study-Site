import type { ComparisonTable as ComparisonTableData } from "@/content/schema";

export function ComparisonTable({ data }: { data: ComparisonTableData }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="px-4 py-3 font-semibold text-fg-subtle">{data.title}</th>
            {data.columns.map((c) => (
              <th key={c} className="px-4 py-3 font-semibold text-fg">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.aspect} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium text-fg-muted">{row.aspect}</td>
              {row.values.map((v, i) => (
                <td key={i} className="px-4 py-3 text-fg-muted">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
