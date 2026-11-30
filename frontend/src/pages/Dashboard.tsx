import { useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Map as MapIcon, Mic, Radio } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import KpiDeck from "@/components/KpiDeck";
import CityMap from "@/components/CityMap";
import PriorityQueue from "@/components/PriorityQueue";
import HotspotAlerts from "@/components/HotspotAlerts";
import CategoryChart from "@/components/CategoryChart";
import ReportsTable from "@/components/ReportsTable";
import IncidentDetailDialog from "@/components/IncidentDetailDialog";
import HolographicDigitalTwin from "@/components/HolographicDigitalTwin";
import { useHotspots, useReports, useStats } from "@/lib/civic";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const [selected, setSelected] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"twin" | "map">("twin");
  const reports = useReports({});
  const hotspots = useHotspots();
  const stats = useStats();

  return (
    <div className="space-y-5" data-testid="dashboard-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">City intelligence · Bengaluru</div>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl">
            City Pulse <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-violet-400 bg-clip-text text-transparent">Command Center</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400" data-testid="dashboard-updated-at">
            {stats.data && !stats.isError
              ? `Live snapshot · ${format(new Date(stats.data.generated_at), "EEE d MMM, HH:mm")}`
              : "Waiting for the incident feed…"}
          </p>
        </div>
        <Link
          to="/report"
          className={cn(buttonVariants({ size: "lg" }), "h-11 gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-teal-500 px-5 text-white shadow-[0_0_30px_rgba(139,92,246,0.35)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5")}
          data-testid="dashboard-new-report-button"
        >
          <Mic className="size-4" /> New voice report
        </Link>
      </div>

      <KpiDeck />

      {/* Holographic Digital Twin vs Geographic Map View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-slate-900/80 p-1 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
          <button
            type="button"
            onClick={() => setViewMode("twin")}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-mono font-medium transition-all",
              viewMode === "twin"
                ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-cyan-200 border border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                : "text-slate-400 hover:text-slate-200 border border-transparent"
            )}
          >
            <Radio className="size-3.5 text-cyan-400 animate-pulse" />
            Holographic Acoustic Digital Twin
            <span className="rounded-full bg-cyan-400/20 px-1.5 py-0.5 text-[9px] text-cyan-300 font-bold">15 NODES</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-mono font-medium transition-all",
              viewMode === "map"
                ? "bg-gradient-to-r from-slate-800 to-slate-700 text-slate-100 border border-slate-600 shadow-sm"
                : "text-slate-400 hover:text-slate-200 border border-transparent"
            )}
          >
            <MapIcon className="size-3.5" />
            Geographic Command Map
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
            Acoustic Mesh: 15 Micro-Nodes
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline text-teal-300/80">Beamforming Radar Active</span>
        </div>
      </div>

      {viewMode === "twin" ? (
        <HolographicDigitalTwin
          reports={reports.isError ? [] : (reports.data ?? [])}
          hotspots={hotspots.isError ? [] : (hotspots.data ?? [])}
          onSelectReport={setSelected}
        />
      ) : (
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-8">
            <div className="glass h-[560px] rounded-2xl p-1.5">
              <CityMap
                reports={reports.isError ? [] : (reports.data ?? [])}
                hotspots={hotspots.isError ? [] : (hotspots.data ?? [])}
                onSelect={setSelected}
              />
            </div>
          </div>
          <div className="col-span-12 lg:col-span-4">
            <PriorityQueue onSelect={setSelected} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-12 gap-4">
        {viewMode === "twin" && (
          <div className="col-span-12">
            <PriorityQueue onSelect={setSelected} />
          </div>
        )}
        <div className="col-span-12 lg:col-span-7">
          <CategoryChart />
        </div>
        <div className="col-span-12 lg:col-span-5">
          <HotspotAlerts onSelectAnomaly={setSelected} />
        </div>

        <div className="col-span-12">
          <ReportsTable onSelect={setSelected} />
        </div>
      </div>

      <IncidentDetailDialog reportId={selected} onClose={() => setSelected(null)} onSelectReport={setSelected} />
    </div>
  );
}
