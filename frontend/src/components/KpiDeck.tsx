import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Inbox, Radio } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useStats } from "@/lib/civic";
import { cn } from "@/lib/utils";

interface Tile {
  key: string;
  label: string;
  value: number | undefined;
  sub: string;
  icon: LucideIcon;
  tone: string;
  iconTone: string;
}

export default function KpiDeck() {
  const { data, isError } = useStats();
  const s = isError ? undefined : data;

  const tiles: Tile[] = [
    { key: "total-reports", label: "Total reports", value: s?.total_reports, sub: s ? `+${s.reports_24h} in last 24h` : "—", icon: Inbox, tone: "from-violet-500/10", iconTone: "text-violet-300 bg-violet-500/15" },
    { key: "active-incidents", label: "Active incidents", value: s?.active_incidents, sub: s ? `Avg priority ${s.avg_priority}/100` : "—", icon: Radio, tone: "from-teal-500/10", iconTone: "text-teal-300 bg-teal-500/15" },
    { key: "high-priority", label: "High priority", value: s?.high_priority, sub: s ? `${s.emerging_hotspots} emerging hotspots` : "—", icon: AlertTriangle, tone: "from-rose-500/12", iconTone: "text-rose-300 bg-rose-500/15" },
    { key: "resolved", label: "Resolved", value: s?.resolved, sub: s ? `${s.resolution_rate}% resolution rate` : "—", icon: CheckCircle2, tone: "from-emerald-500/10", iconTone: "text-emerald-300 bg-emerald-500/15" },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" data-testid="kpi-deck">
      {tiles.map((t, i) => (
        <motion.div
          key={t.key}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06, duration: 0.35 }}
          className={cn("glass glass-hover relative overflow-hidden rounded-2xl bg-gradient-to-br to-transparent p-4 sm:p-5", t.tone)}
          data-testid={`kpi-${t.key}`}
        >
          <div className="flex items-start justify-between">
            <span className="label-mono">{t.label}</span>
            <span className={cn("grid size-8 place-items-center rounded-lg", t.iconTone)}>
              <t.icon className="size-4" />
            </span>
          </div>
          <div className="mt-3 font-heading text-4xl font-black tracking-tight text-slate-50 sm:text-5xl" data-testid={`kpi-${t.key}-value`}>
            {t.value ?? <span className="text-slate-600">––</span>}
          </div>
          <div className="mt-1 text-xs text-slate-400">{t.sub}</div>
        </motion.div>
      ))}
    </section>
  );
}
