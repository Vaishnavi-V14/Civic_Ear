import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CATEGORY_COLORS, LANGUAGE_SHORT, useStats } from "@/lib/civic";

export default function CategoryChart() {
  const { data, isError } = useStats();
  const stats = isError ? undefined : data;
  const rows = (stats?.categories ?? []).map((c) => ({ ...c, short: c.category.split(" ")[0] }));
  const langTotal = Object.values(stats?.languages ?? {}).reduce((a, b) => a + b, 0);

  return (
    <section className="glass flex h-full flex-col rounded-2xl p-4 sm:p-5" data-testid="category-chart">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-mono">Category distribution</div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-50">What Bengaluru is reporting</h2>
        </div>
        <div className="flex gap-2" data-testid="language-mix">
          {Object.entries(stats?.languages ?? {}).map(([lang, n]) => (
            <span key={lang} className="rounded-lg border border-slate-700/60 bg-slate-900/60 px-2 py-1 font-mono text-[11px] text-slate-300">
              {LANGUAGE_SHORT[lang] ?? lang} {langTotal ? Math.round((n / langTotal) * 100) : 0}%
            </span>
          ))}
        </div>
      </div>

      <div className="h-[280px] flex-1">
        {rows.length === 0 ? (
          <div className="grid h-full place-items-center text-sm text-slate-500" data-testid="category-chart-empty">
            Category data will appear once the API is reachable.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke="#1E293B" />
              <XAxis type="number" stroke="#475569" tick={{ fill: "#64748B", fontSize: 11 }} />
              <YAxis type="category" dataKey="category" width={150} stroke="#475569" tick={{ fill: "#CBD5E1", fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: "rgba(139,92,246,0.08)" }}
                contentStyle={{ background: "#111827", border: "1px solid rgba(139,92,246,0.35)", borderRadius: 10, color: "#F1F5F9" }}
                formatter={(value: number, name: string) => [value, name === "total" ? "All reports" : "Active"]}
              />
              <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={14}>
                {rows.map((r) => (
                  <Cell key={r.category} fill={CATEGORY_COLORS[r.category] ?? "#8B5CF6"} fillOpacity={0.35} />
                ))}
              </Bar>
              <Bar dataKey="active" radius={[0, 6, 6, 0]} barSize={14}>
                {rows.map((r) => (
                  <Cell key={r.category} fill={CATEGORY_COLORS[r.category] ?? "#8B5CF6"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="mt-2 flex gap-4 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-violet-400/40" /> All reports</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-violet-400" /> Active</span>
      </div>
    </section>
  );
}
