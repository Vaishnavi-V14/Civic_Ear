import { motion } from "motion/react";
import { ChevronRight, MapPin, Repeat, Siren } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { LEVEL_STYLES, usePriorityQueue } from "@/lib/civic";
import { cn } from "@/lib/utils";

function ScoreRing({ score, hex }: { score: number; hex: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid size-12 shrink-0 place-items-center">
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="#1E293B" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={hex} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} />
      </svg>
      <span className="font-heading text-sm font-black text-slate-50">{score}</span>
    </div>
  );
}

export default function PriorityQueue({ onSelect }: { onSelect: (id: string) => void }) {
  const { data, isError, isLoading } = usePriorityQueue(6);
  const items = isError ? [] : (data ?? []);

  return (
    <section className="glass flex h-full flex-col rounded-2xl p-4 sm:p-5" data-testid="priority-queue" aria-live="polite">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="label-mono">Explainable priority</div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-50">Priority queue</h2>
        </div>
        <span className="grid size-9 place-items-center rounded-xl bg-rose-500/15 text-rose-300">
          <Siren className="size-4" />
        </span>
      </div>

      <div className="flex-1 space-y-2.5">
        {isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-800/50" />)}
        {!isLoading && items.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500" data-testid="priority-queue-empty">
            No active incidents to rank right now.
          </div>
        )}
        {items.map((r, i) => {
          const lvl = LEVEL_STYLES[r.priority_level];
          const top = [...r.factors].sort((a, b) => b.points / b.max - a.points / a.max).slice(0, 2);
          return (
            <motion.button
              type="button"
              key={r.id}
              onClick={() => onSelect(r.id)}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="group flex w-full items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 text-left transition-[border-color,background-color] duration-200 hover:border-violet-500/40 hover:bg-slate-900/80"
              data-testid={`priority-card-${i}`}
            >
              <ScoreRing score={r.priority_score} hex={lvl.hex} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={cn("rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider", lvl.badge)}>{lvl.label}</span>
                  {r.recurring && (
                    <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                      <Repeat className="size-3" /> Recurring
                    </span>
                  )}
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-slate-100">{r.title}</div>
                <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                  <MapPin className="size-3" />
                  {r.ward} · {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                </div>
                <div className="mt-1 truncate text-[11px] text-slate-400">
                  Why: {top.map((f) => f.reason).join(" · ")}
                </div>
              </div>
              <ChevronRight className="size-4 shrink-0 text-slate-600 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-violet-300" />
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
