import { useState } from "react";
import {
  Activity,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Disc,
  Home,
  Mic,
  Settings,
  Sparkles,
  Waves,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavTab =
  | "dashboard"
  | "voice-report"
  | "acoustic-lab"
  | "investigation"
  | "evidence-graph"
  | "city-command"
  | "analytics"
  | "settings";

interface Props {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  compact?: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "voice-report", label: "Voice Report", icon: Mic },
  { id: "acoustic-lab", label: "Acoustic Lab", icon: Activity },
  { id: "investigation", label: "Investigation Agent", icon: Sparkles },
  { id: "evidence-graph", label: "Evidence Graph", icon: Disc },
  { id: "city-command", label: "City Command", icon: Compass },
  { id: "analytics", label: "Analytics", icon: BarChart2 },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function CivicEarSidebar({ activeTab, onSelectTab, compact = false }: Props) {
  const [collapsed, setCollapsed] = useState(compact);

  // If on dashboard, default expanded unless user toggles; if on subpages, default to compact matching screenshots
  const isCompact = compact || collapsed;

  return (
    <aside
      className={cn(
        "flex flex-col justify-between border border-slate-800/80 bg-[#060a13] p-3 backdrop-blur-2xl transition-all duration-300 min-h-[calc(100vh-2rem)] rounded-3xl my-3 ml-3 shadow-[0_0_30px_rgba(0,0,0,0.8)] z-30",
        isCompact ? "w-18 items-center" : "w-64"
      )}
      data-testid="civic-ear-sidebar"
    >
      <div className={cn("space-y-6 w-full", isCompact && "flex flex-col items-center")}>
        {/* Brand / Soundwave Logo */}
        {isCompact ? (
          <div className="flex flex-col items-center pt-2">
            <button
              type="button"
              onClick={() => onSelectTab("dashboard")}
              title="Civic Ear"
              className="flex size-11 items-center justify-center rounded-2xl bg-[#081b28] border border-cyan-500/40 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)] hover:border-cyan-400 transition-colors"
            >
              <Waves className="size-6" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-3">
              <div className="relative flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-400/40 shadow-[0_0_20px_rgba(6,182,212,0.4)]">
                <div className="flex items-center gap-0.5">
                  <span className="h-2 w-0.5 rounded-full bg-cyan-300 animate-pulse" />
                  <span className="h-4 w-0.5 rounded-full bg-cyan-200" />
                  <span className="h-6 w-0.5 rounded-full bg-cyan-100 shadow-[0_0_8px_#22d3ee]" />
                  <span className="h-4 w-0.5 rounded-full bg-cyan-200" />
                  <span className="h-2 w-0.5 rounded-full bg-cyan-300 animate-pulse" />
                </div>
              </div>
              <div>
                <span className="font-heading text-lg font-extrabold tracking-tight text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.3)]">
                  CIVIC EAR
                </span>
                <span className="block font-mono text-[9px] uppercase tracking-[0.25em] text-cyan-300/80">
                  Listen · Analyze · Act
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="text-slate-500 hover:text-slate-300 transition-colors p-1"
              title="Collapse sidebar"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <nav className={cn("space-y-2", isCompact ? "flex flex-col items-center" : "w-full")} aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            if (isCompact) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  title={item.label}
                  className={cn(
                    "group flex size-11 items-center justify-center rounded-2xl transition-all duration-200 relative",
                    isActive
                      ? "bg-[#18233c] text-cyan-300 border border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.35)]"
                      : "text-slate-400 hover:bg-slate-900/60 hover:text-slate-200"
                  )}
                  data-testid={`nav-item-${item.id}`}
                >
                  <Icon
                    className={cn(
                      "size-5 transition-transform duration-200 group-hover:scale-110",
                      isActive ? "text-cyan-300 drop-shadow-[0_0_6px_#22d3ee]" : "text-slate-400"
                    )}
                  />
                  {isActive && (
                    <span className="absolute -left-1 top-2.5 bottom-2.5 w-1 rounded-r-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                  )}
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={cn(
                  "group flex w-full items-center gap-3.5 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_0_25px_rgba(139,92,246,0.5)] border border-violet-400/40"
                    : "text-slate-400 hover:bg-slate-900/60 hover:text-slate-200"
                )}
                data-testid={`nav-item-${item.id}`}
              >
                <Icon
                  className={cn(
                    "size-5 transition-transform duration-200 group-hover:scale-110",
                    isActive ? "text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.7)]" : "text-slate-400"
                  )}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section */}
      {isCompact ? (
        <div className="flex flex-col items-center pb-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="text-slate-500 hover:text-cyan-300 transition-colors p-2"
            title="Expand menu"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-[#0a0f26]/60 to-[#050817]/95 p-3 text-center">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
          <div className="flex items-end justify-center gap-1 h-12 mb-2 opacity-70">
            <div className="w-1.5 h-6 bg-cyan-400/40 rounded-t" />
            <div className="w-2 h-9 bg-blue-500/50 rounded-t" />
            <div className="w-1.5 h-12 bg-indigo-500/60 rounded-t" />
            <div className="w-2.5 h-10 bg-violet-500/50 rounded-t" />
            <div className="w-1.5 h-7 bg-cyan-400/40 rounded-t" />
            <div className="w-2 h-11 bg-indigo-500/50 rounded-t" />
            <div className="w-1.5 h-5 bg-blue-400/40 rounded-t" />
          </div>
          <p className="font-heading text-xs font-semibold text-slate-300">
            Smarter Cities.
          </p>
          <p className="font-mono text-[10px] text-cyan-400">
            Quieter Tomorrow.
          </p>
        </div>
      )}
    </aside>
  );
}
