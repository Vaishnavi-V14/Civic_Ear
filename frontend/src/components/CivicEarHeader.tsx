import { Bell, ChevronDown, Sun, Waves } from "lucide-react";

interface Props {
  city?: string;
  weather?: string;
  userName?: string;
  title?: string;
  isDashboard?: boolean;
}

export default function CivicEarHeader({
  city = "Bengaluru",
  weather = "28°C",
  userName = "V",
  title = "AI-Powered Urban Sound Investigation Agent",
  isDashboard = true,
}: Props) {
  if (isDashboard) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-4 py-2 px-1" data-testid="civic-ear-header">
        {/* Soundwave Investigation Agent Badge */}
        <div className="flex items-center gap-3">
          <div className="relative flex size-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600/30 via-indigo-600/20 to-cyan-500/30 border border-cyan-400/30 shadow-[0_0_24px_rgba(6,182,212,0.35)]">
            <div className="flex items-center gap-0.5">
              <span className="h-2 w-0.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="h-4 w-0.5 rounded-full bg-cyan-300" />
              <span className="h-6 w-0.5 rounded-full bg-cyan-100 shadow-[0_0_8px_#22d3ee]" />
              <span className="h-4 w-0.5 rounded-full bg-cyan-300" />
              <span className="h-2 w-0.5 rounded-full bg-cyan-400 animate-pulse" />
            </div>
          </div>

          <div>
            <h1 className="font-heading text-lg font-black tracking-tight text-white sm:text-xl">
              CIVIC EAR
            </h1>
            <p className="text-xs text-slate-400">
              AI for a Quieter, Safer City
            </p>
          </div>
        </div>

        {/* Center Motto */}
        <div className="hidden md:flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-slate-800/80 bg-[#091122]/90 shadow-inner">
          <span className="font-heading text-sm font-semibold tracking-wide text-slate-200">
            Listen
          </span>
          <span className="text-slate-500">•</span>
          <span className="font-heading text-sm font-semibold tracking-wide text-cyan-300">
            Detect
          </span>
          <span className="text-slate-500">•</span>
          <span className="font-heading text-sm font-semibold tracking-wide text-indigo-300">
            Investigate
          </span>
          <span className="text-slate-500">•</span>
          <span className="font-heading text-sm font-semibold tracking-wide text-emerald-300">
            Act
          </span>
        </div>

        {/* Right Status Controls */}
        <div className="flex items-center gap-3">
          {/* System Online Status Pill */}
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-1 text-xs font-mono font-medium text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)]">
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
            <span>System Online</span>
          </div>

          {/* City Selector */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md hover:border-slate-600 transition-colors cursor-pointer">
            <span>{city}</span>
            <ChevronDown className="size-3.5 text-slate-400" />
          </div>

          {/* Weather Indicator */}
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/25 px-2.5 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md">
            <Sun className="size-3.5 text-amber-400" />
            <span>{weather}</span>
          </div>

          {/* User Profile Avatar */}
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 border border-violet-400/50 text-sm font-bold text-white shadow-[0_0_20px_rgba(139,92,246,0.4)] cursor-pointer">
            {userName}
          </div>
        </div>
      </header>
    );
  }

  // Sub-views header matching Screenshots 2, 3, 4, 5, 6
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 py-2 px-1" data-testid="civic-ear-sub-header">
      {/* City Operations / Bengaluru + Page Title */}
      <div className="flex items-center gap-3.5">
        <div className="flex size-10 items-center justify-center rounded-xl bg-[#091e2b] border border-cyan-500/40 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
          <Waves className="size-5" />
        </div>
        <div>
          <span className="block text-[11px] font-mono uppercase tracking-widest text-slate-400">
            CITY OPERATIONS / {city.toUpperCase()}
          </span>
          <h1 className="font-heading text-xl font-bold tracking-tight text-white">
            {title}
          </h1>
        </div>
      </div>

      {/* Right Status Controls */}
      <div className="flex items-center gap-3">
        {/* Live Status Pill */}
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-1 text-xs font-mono font-medium text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
          <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
          <span>Live</span>
        </div>

        {/* City Selector */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md hover:border-slate-600 transition-colors cursor-pointer">
          <span>{city}</span>
          <ChevronDown className="size-3.5 text-slate-400" />
        </div>

        {/* Bell Notification Button */}
        <button
          type="button"
          aria-label="Notifications"
          className="flex size-9 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900/80 text-slate-300 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
        >
          <Bell className="size-4" />
        </button>

        {/* User Profile Avatar VV */}
        <div className="flex size-9 items-center justify-center rounded-full bg-[#1e293b] border border-blue-500/40 text-xs font-mono font-bold text-white shadow-[0_0_15px_rgba(59,130,246,0.3)] cursor-pointer">
          VV
        </div>
      </div>
    </header>
  );
}
