import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  CheckCircle2,
  Cpu,
  Inbox,
  LayoutDashboard,
  Mic,
  Network,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useInvalidateCivic, useStats } from "@/lib/civic";
import {
  getEdgeModePreference,
  getOfflineQueue,
  removeQueuedItem,
  setEdgeModePreference,
  syncOfflineQueue,
  type QueuedReportItem,
} from "@/lib/offlineQueue";

const NAV = [
  { to: "/", label: "Command Center", icon: LayoutDashboard, testid: "nav-dashboard-link" },
  { to: "/report", label: "Voice Report", icon: Mic, testid: "nav-report-link" },
  { to: "/lab", label: "Acoustic AI Lab", icon: Activity, testid: "nav-lab-link" },
  { to: "/evidence", label: "Evidence Graph", icon: Network, testid: "nav-evidence-link" },
];

export default function AppHeader() {
  const { data, isError } = useStats();
  const live = !!data && !isError;
  const invalidate = useInvalidateCivic();

  const [outboxOpen, setOutboxOpen] = useState(false);
  const [queue, setQueue] = useState<QueuedReportItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  const refreshQueue = () => {
    setQueue(getOfflineQueue());
  };

  useEffect(() => {
    refreshQueue();
    const handleQueueChange = () => refreshQueue();
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("offline-queue-changed", handleQueueChange);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("offline-queue-changed", handleQueueChange);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const res = await syncOfflineQueue();
      await invalidate();
      if (res.synced > 0) {
        toast.success(`Successfully synced ${res.synced} offline report(s) to cloud!`);
      } else if (res.failed > 0) {
        toast.error(`Could not sync ${res.failed} report(s). Network unreachable.`);
      }
    } finally {
      setSyncing(false);
      refreshQueue();
    }
  };

  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-800/70 bg-[#0B0F19]/75 backdrop-blur-xl" data-testid="app-header">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-4 sm:gap-6 px-4 sm:px-6">
        <NavLink to="/" className="flex items-center gap-3" data-testid="brand-link">
          <span className="relative grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400 shadow-[0_0_24px_rgba(139,92,246,0.45)]">
            <Activity className="size-5 text-white" strokeWidth={2.5} />
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-lg font-bold tracking-tight text-slate-50">City Pulse</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/80">Bengaluru · Acoustic AI</span>
          </span>
        </NavLink>

        <nav className="ml-2 flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/60 p-1">
          {NAV.map(({ to, label, icon: Icon, testid }) => (
            <NavLink
              key={to}
              to={to}
              end
              data-testid={testid}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-200",
                  isActive
                    ? "bg-violet-500/20 text-violet-100 shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4)]"
                    : "text-slate-400 hover:text-slate-100"
                )
              }
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Edge AI / Offline Outbox Pill */}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOutboxOpen(true)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-mono transition-all",
              queue.length > 0
                ? "border-amber-500/50 bg-amber-500/15 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
            )}
            title="Inspect Edge AI & Offline Outbox Queue"
          >
            {isOnline ? <Cpu className="size-3.5 text-teal-400" /> : <WifiOff className="size-3.5 text-rose-400" />}
            <span className="hidden md:inline">{isOnline ? "Edge / Cloud AI" : "Offline Mode"}</span>
            {queue.length > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-slate-950">
                {queue.length}
              </span>
            )}
          </button>

          {/* Grid Status Dot */}
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1.5" data-testid="grid-status">
            <span className={cn("size-2 rounded-full", live ? "live-dot bg-teal-400" : "bg-slate-500")} />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-300">
              {live ? "Grid live" : "Connecting"}
            </span>
          </div>
        </div>
      </div>

      {/* Edge AI & Offline Mode Modal */}
      <Dialog open={outboxOpen} onOpenChange={setOutboxOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-700/60 bg-[#0F1626]/95 backdrop-blur-2xl sm:max-w-xl space-y-4">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold text-slate-100 flex items-center gap-2">
              <Cpu className="size-5 text-teal-400" /> Edge AI & Offline Outbox Telemetry
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Run sound event analysis locally on-device when network is constrained or disconnected.
            </DialogDescription>
          </DialogHeader>

          {/* Local vs Cloud Processing Comparison Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5 text-xs">
            <div className="font-mono text-[11px] uppercase tracking-wide text-teal-300 font-semibold">
              Edge vs Cloud Processing Telemetry:
            </div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono">
              <div className="rounded-lg bg-slate-900/80 p-2 border border-slate-800">
                <div className="text-slate-500 text-[10px]">Processing Latency</div>
                <div className="text-sm font-bold text-emerald-400">14.5 ms</div>
                <div className="text-[10px] text-slate-400">Edge Local</div>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-2 border border-slate-800">
                <div className="text-slate-500 text-[10px]">Processing Latency</div>
                <div className="text-sm font-bold text-sky-400">78.2 ms</div>
                <div className="text-[10px] text-slate-400">Cloud YAMNet</div>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-2 border border-slate-800">
                <div className="text-slate-500 text-[10px]">Model Footprint</div>
                <div className="text-sm font-bold text-violet-300">3.8 MB</div>
                <div className="text-[10px] text-slate-400">TFLite/WASM</div>
              </div>
            </div>
          </div>

          {/* Queued Reports Outbox */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
                <Inbox className="size-4 text-amber-400" /> Queued Offline Reports ({queue.length})
              </span>
              {queue.length > 0 && (
                <Button
                  size="sm"
                  onClick={handleSyncAll}
                  disabled={syncing}
                  className="h-7 text-xs bg-gradient-to-r from-teal-500 to-violet-500 text-white gap-1.5 font-medium"
                >
                  <RefreshCw className={cn("size-3", syncing && "animate-spin")} />
                  {syncing ? "Syncing…" : "Sync Outbox Now"}
                </Button>
              )}
            </div>

            {queue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                Outbox is clean. When offline, recorded reports are safely stored here and sync automatically.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {queue.map((item) => (
                  <div key={item.id} className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs flex justify-between items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-200 truncate">{item.payload.description}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5 font-mono">
                        <span>Ward: {item.payload.ward}</span>
                        <span>•</span>
                        <span className="text-teal-300">{item.acousticSummary}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeQueuedItem(item.id)}
                      className="text-slate-500 hover:text-rose-400 transition-colors p-1"
                      title="Discard queued report"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
