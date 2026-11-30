import { AlertTriangle, Flame, Radio, Repeat, Sparkles, TrendingUp, Waves } from "lucide-react";
import { useAnomalies, useHotspots } from "@/lib/civic";
import { cn } from "@/lib/utils";

const LEVEL_TONE = {
  critical: "border-rose-500/30 bg-rose-500/8",
  elevated: "border-amber-500/30 bg-amber-500/8",
  watch: "border-violet-500/30 bg-violet-500/8",
} as const;

export default function HotspotAlerts({ onSelectAnomaly }: { onSelectAnomaly?: (reportId: string) => void }) {
  const { data: hotspotsData, isError: hError, isLoading: hLoading } = useHotspots();
  const { data: anomaliesData, isLoading: aLoading } = useAnomalies();

  const hotspots = hError ? [] : (hotspotsData ?? []);
  const anomalies = anomaliesData ?? [];
  const emerging = hotspots.filter((h) => h.emerging).sort((a, b) => b.recent_count - a.recent_count).slice(0, 3);
  const recurring = hotspots.filter((h) => h.recurring_categories.length > 0).slice(0, 4);

  return (
    <section className="glass flex h-full flex-col rounded-2xl p-4 sm:p-5 space-y-4" data-testid="hotspot-alerts">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <div className="label-mono flex items-center gap-1.5 text-teal-400">
            <Radio className="size-3" /> Emerging Anomaly Intelligence
          </div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-50">Infrastructure anomalies</h2>
        </div>
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-tr from-amber-500/20 to-rose-500/20 text-amber-300 border border-amber-500/30">
          <Flame className="size-4" />
        </span>
      </div>

      {/* Emerging Multi-Modal Anomaly Clusters */}
      <div className="space-y-2.5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
          <span>Acoustic & Spatial Anomaly Signals:</span>
          <span>Multi-Report Bursts</span>
        </div>

        {aLoading && <div className="h-16 animate-pulse rounded-xl bg-slate-800/50" />}

        {!aLoading && anomalies.length === 0 && emerging.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-500" data-testid="hotspots-empty">
            No anomalous infrastructure spikes detected across city sensors.
          </div>
        )}

        {anomalies.slice(0, 3).map((a) => (
          <div
            key={a.id}
            onClick={() => a.report_ids[0] && onSelectAnomaly?.(a.report_ids[0])}
            className={cn(
              "group cursor-pointer rounded-xl border p-3 transition-all duration-200 hover:scale-[1.01] hover:border-violet-500/50",
              a.severity_tier === "critical"
                ? "border-rose-500/40 bg-rose-950/20 shadow-[0_0_15px_rgba(244,63,94,0.1)]"
                : "border-amber-500/30 bg-amber-950/20"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      a.severity_tier === "critical" ? "bg-rose-500 animate-ping" : "bg-amber-400"
                    )}
                  />
                  <span className="font-heading text-sm font-bold text-slate-100 truncate">{a.ward}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-300">
                    {a.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300 leading-snug line-clamp-2">{a.hypothesis}</p>
              </div>

              <div className="text-right font-mono flex-shrink-0">
                <div className="text-xs font-bold text-rose-300">+{a.growth_pct}% Spike</div>
                <div className="text-[10px] text-slate-400">{a.cluster_size} reports · {a.radius_meters}m</div>
              </div>
            </div>

            {a.primary_acoustic_event && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-mono text-teal-300 bg-teal-500/10 border border-teal-500/20 rounded px-2 py-0.5">
                <Waves className="size-3" />
                <span>Acoustic cluster signature: {a.primary_acoustic_event}</span>
              </div>
            )}
          </div>
        ))}

        {/* Existing Emerging Hotspots */}
        {emerging.map((h) => (
          <div
            key={h.ward}
            className={cn("flex items-center gap-3 rounded-xl border p-3", LEVEL_TONE[h.level])}
            data-testid={`hotspot-alert-${h.ward.toLowerCase().replace(/\s+/g, "-")}`}
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-100">{h.ward}</div>
              <div className="truncate text-[11px] text-slate-400">
                {h.recent_count} reports this week vs {h.previous_count} last · {h.top_category}
              </div>
            </div>
            <div className="flex items-center gap-1 font-mono text-sm font-bold text-rose-300">
              <TrendingUp className="size-3.5" />
              {h.growth_pct > 0 ? `+${h.growth_pct}%` : `${h.growth_pct}%`}
            </div>
          </div>
        ))}
      </div>

      {/* Recurring Issue Alerts */}
      <div className="border-t border-slate-800 pt-3">
        <div className="label-mono mb-2 flex items-center gap-1.5">
          <Repeat className="size-3" /> Recurring Civic Failure Nodes
        </div>
        <div className="space-y-1.5" data-testid="recurring-alerts">
          {recurring.length === 0 && <div className="text-xs text-slate-500">No recurring patterns in the last 30 days.</div>}
          {recurring.map((h) => (
            <div key={h.ward} className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-medium text-slate-200">{h.ward}</span>
              {h.recurring_categories.map((c) => (
                <span key={c} className="rounded-md border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-200">
                  {c}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
