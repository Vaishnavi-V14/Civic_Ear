import type { PriorityFactor } from "@/lib/types";

const FACTOR_COLORS: Record<string, string> = {
  severity: "bg-rose-400",
  density: "bg-violet-400",
  safety: "bg-amber-400",
  age: "bg-sky-400",
  corroboration: "bg-teal-400",
};

export default function PriorityBreakdown({ factors, compact = false }: { factors: PriorityFactor[]; compact?: boolean }) {
  return (
    <div className="space-y-2.5" data-testid="priority-breakdown">
      {factors.map((f) => (
        <div key={f.key} data-testid={`factor-${f.key}`}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="font-medium text-slate-200">{f.label}</span>
            <span className="font-mono text-slate-400">
              <span className="text-slate-100">{f.points}</span>/{f.max}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full ${FACTOR_COLORS[f.key] ?? "bg-violet-400"} transition-[width] duration-500`}
              style={{ width: `${(f.points / f.max) * 100}%` }}
            />
          </div>
          {!compact && <div className="mt-1 text-[11px] text-slate-500">{f.reason}</div>}
        </div>
      ))}
    </div>
  );
}
