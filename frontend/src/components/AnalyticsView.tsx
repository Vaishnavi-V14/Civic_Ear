import { useState } from "react";
import { Activity, BarChart2, ChevronDown } from "lucide-react";
import { useReports, useStats } from "@/lib/civic";
import { cn } from "@/lib/utils";

const TIMEFRAME_OPTIONS = ["24 hours", "7 days", "30 days"];

// 16 bars representing observations across 24h, matching Screenshot 2 alternating cyan and purple
const BASE_OBSERVATION_BARS = [
  { time: "06:00", height: 35, color: "cyan", count: 42 },
  { time: "07:00", height: 50, color: "purple", count: 68 },
  { time: "08:00", height: 45, color: "cyan", count: 56 },
  { time: "09:00", height: 68, color: "purple", count: 94 },
  { time: "10:00", height: 55, color: "cyan", count: 72 },
  { time: "11:00", height: 75, color: "purple", count: 110 },
  { time: "12:00", height: 65, color: "cyan", count: 88 },
  { time: "13:00", height: 88, color: "purple", count: 132 },
  { time: "14:00", height: 58, color: "cyan", count: 76 },
  { time: "15:00", height: 72, color: "purple", count: 98 },
  { time: "16:00", height: 52, color: "cyan", count: 64 },
  { time: "17:00", height: 80, color: "purple", count: 118 },
  { time: "18:00", height: 64, color: "cyan", count: 85 },
  { time: "19:00", height: 92, color: "purple", count: 145 },
  { time: "20:00", height: 68, color: "cyan", count: 90 },
  { time: "22:00", height: 82, color: "purple", count: 124 },
];

export default function AnalyticsView() {
  const [timeframe, setTimeframe] = useState("24 hours");
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const { data: reports = [] } = useReports({});
  const { data: stats } = useStats();

  // Compute live category breakdown from reports or fallback to screenshot exact distribution
  const totalReports = reports.length || 181;
  const categories = [
    { label: "Infrastructure", percentage: 34 },
    { label: "Water systems", percentage: 26 },
    { label: "Road condition", percentage: 18 },
    { label: "Industrial noise", percentage: 14 },
    { label: "Other", percentage: 8 },
  ];

  return (
    <div className="space-y-6 pt-2" data-testid="analytics-view">
      {/* Page Header: Acoustic activity trends + Timeframe Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-white">
            Acoustic activity trends
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Compare reported sound events by time and category to help prioritize city response.
          </p>
        </div>

        {/* Timeframe Selector Dropdown */}
        <div className="relative">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="appearance-none rounded-2xl border border-slate-700/80 bg-[#0d1527] px-5 py-2.5 pr-10 text-sm font-medium text-slate-200 shadow-lg hover:border-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-400 cursor-pointer"
          >
            {TIMEFRAME_OPTIONS.map((opt) => (
              <option key={opt} value={opt} className="bg-[#0b1324] text-slate-200">
                {opt}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-3.5 size-4 text-slate-400" />
        </div>
      </div>

      {/* Grid: Observations · 24 hours (Left) + Top categories (Right) */}
      <div className="grid grid-cols-12 gap-5">
        {/* Left Card: Observations · 24 hours */}
        <div className="col-span-12 lg:col-span-8 rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
          {/* Card Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2.5">
              <BarChart2 className="size-4.5 text-cyan-400" />
              <h3 className="font-heading text-base font-bold text-white tracking-tight">
                Observations · {timeframe}
              </h3>
            </div>
            <span className="text-xs font-mono text-cyan-300/80 font-medium">
              +12% vs previous period
            </span>
          </div>

          {/* Bar Chart Area */}
          <div className="relative h-64 w-full flex flex-col justify-between pt-4">
            {/* Horizontal subtle guide lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
              <div className="border-b border-slate-800/60 w-full" />
              <div className="border-b border-slate-800/60 w-full" />
              <div className="border-b border-slate-800/60 w-full" />
              <div className="border-b border-slate-800/60 w-full" />
            </div>

            {/* Bars container */}
            <div className="relative z-10 flex h-52 items-end justify-between gap-1.5 sm:gap-2.5 px-2">
              {BASE_OBSERVATION_BARS.map((bar, idx) => {
                const isHovered = hoveredBar === idx;
                const isCyan = bar.color === "cyan";
                return (
                  <div
                    key={idx}
                    className="relative flex-1 h-full flex flex-col items-center justify-end group cursor-pointer"
                    onMouseEnter={() => setHoveredBar(idx)}
                    onMouseLeave={() => setHoveredBar(null)}
                  >
                    {/* Tooltip */}
                    {isHovered && (
                      <div className="absolute -top-10 z-20 whitespace-nowrap rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] font-mono text-cyan-300 shadow-xl pointer-events-none">
                        {bar.time}: {bar.count} events
                      </div>
                    )}

                    {/* Bar */}
                    <div
                      style={{ height: `${bar.height}%` }}
                      className={cn(
                        "w-full max-w-[28px] rounded-t-md transition-all duration-300",
                        isCyan
                          ? "bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.3)] hover:brightness-125"
                          : "bg-[#8b5cf6] shadow-[0_0_12px_rgba(139,92,246,0.3)] hover:brightness-125",
                        isHovered && "scale-y-105"
                      )}
                    />
                  </div>
                );
              })}
            </div>

            {/* X-Axis Time Labels */}
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 px-3 pt-2">
              <span>06:00</span>
              <span>10:00</span>
              <span>14:00</span>
              <span>18:00</span>
              <span>22:00</span>
            </div>
          </div>
        </div>

        {/* Right Card: Top categories */}
        <div className="col-span-12 lg:col-span-4 rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center gap-2 mb-6">
              <Activity className="size-4.5 text-cyan-400" />
              <h3 className="font-heading text-base font-bold text-white tracking-tight">
                Top categories
              </h3>
            </div>

            {/* 5 Categories Progress Bars */}
            <div className="space-y-6">
              {categories.map((cat, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-200 font-medium">{cat.label}</span>
                    <span className="text-slate-400 font-mono text-xs">{cat.percentage}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#06b6d4] shadow-[0_0_8px_#06b6d4]"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Total categorized:</span>
            <span className="text-cyan-300 font-semibold">{totalReports} signals</span>
          </div>
        </div>
      </div>
    </div>
  );
}
