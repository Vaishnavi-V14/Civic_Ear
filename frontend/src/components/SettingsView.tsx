import { useState, useEffect } from "react";
import {
  Cpu,
  HardDrive,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  getEdgeModePreference,
  setEdgeModePreference,
  getOfflineQueue,
  syncOfflineQueue,
  clearOfflineQueue,
  type EdgeModePreference,
  type QueuedReportItem,
} from "@/lib/offlineQueue";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function SettingsView() {
  // Toggle states matching Screenshot 4
  const [priorityAlerts, setPriorityAlerts] = useState(true);
  const [liveAcousticFeed, setLiveAcousticFeed] = useState(true);
  const [dailyDigest, setDailyDigest] = useState(false);
  const [handoffReminders, setHandoffReminders] = useState(true);

  // Edge & Offline Mode states
  const [edgeMode, setEdgeMode] = useState<EdgeModePreference>("auto");
  const [queue, setQueue] = useState<QueuedReportItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    setEdgeMode(getEdgeModePreference());
    setQueue(getOfflineQueue());

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleSavePreferences = () => {
    toast.success("Workspace preferences saved successfully!");
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const res = await syncOfflineQueue();
      setQueue(getOfflineQueue());
      if (res.synced > 0) {
        toast.success(`Synced ${res.synced} offline report(s) successfully!`);
      } else if (res.failed > 0) {
        toast.error(`Could not sync ${res.failed} report(s).`);
      } else {
        toast.info("Outbox is already empty.");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleClearOutbox = () => {
    clearOfflineQueue();
    setQueue([]);
    toast.info("Offline queue cleared.");
  };

  return (
    <div className="space-y-6 pt-2 max-w-5xl" data-testid="settings-view">
      {/* Page Header: Workspace preferences + Save preferences button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-white">
            Workspace preferences
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Choose which activity is visible to your operator workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSavePreferences}
          className="rounded-2xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white px-6 py-2.5 text-sm font-semibold shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all hover:scale-[1.02] cursor-pointer"
        >
          Save preferences
        </button>
      </div>

      {/* Group 1: Notifications and monitoring */}
      <div className="rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
        {/* Card Header */}
        <div className="flex items-center gap-2.5 mb-6">
          <Settings className="size-4.5 text-cyan-400" />
          <h3 className="font-heading text-base font-bold text-white tracking-tight">
            Notifications and monitoring
          </h3>
        </div>

        {/* 4 Toggle Rows */}
        <div className="space-y-5">
          {/* Toggle 1: Priority alert notifications */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="block text-sm font-bold text-white">
                Priority alert notifications
              </span>
              <p className="text-xs text-slate-400">
                Receive a prompt when a high-priority signal is detected.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={priorityAlerts}
              onClick={() => setPriorityAlerts(!priorityAlerts)}
              className={cn(
                "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                priorityAlerts ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                  priorityAlerts ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>

          <div className="border-b border-slate-800/60 w-full" />

          {/* Toggle 2: Live acoustic feed */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="block text-sm font-bold text-white">
                Live acoustic feed
              </span>
              <p className="text-xs text-slate-400">
                Show current sensor activity in the dashboard.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={liveAcousticFeed}
              onClick={() => setLiveAcousticFeed(!liveAcousticFeed)}
              className={cn(
                "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                liveAcousticFeed ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                  liveAcousticFeed ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>

          <div className="border-b border-slate-800/60 w-full" />

          {/* Toggle 3: Daily digest */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="block text-sm font-bold text-white">
                Daily digest
              </span>
              <p className="text-xs text-slate-400">
                Prepare a daily summary of city sound trends.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={dailyDigest}
              onClick={() => setDailyDigest(!dailyDigest)}
              className={cn(
                "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                dailyDigest ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                  dailyDigest ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>

          <div className="border-b border-slate-800/60 w-full" />

          {/* Toggle 4: Investigation handoff reminders */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="block text-sm font-bold text-white">
                Investigation handoff reminders
              </span>
              <p className="text-xs text-slate-400">
                Keep open response actions visible to the team.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={handoffReminders}
              onClick={() => setHandoffReminders(!handoffReminders)}
              className={cn(
                "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                handoffReminders ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                  handoffReminders ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Group 2: Privacy and data */}
      <div className="rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-2.5 mb-4">
          <ShieldCheck className="size-4.5 text-teal-400" />
          <h3 className="font-heading text-base font-bold text-white tracking-tight">
            Privacy and data
          </h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed font-sans">
          This preview keeps reports and preferences in page memory. Refreshing the page resets the sample workspace; no audio or report is sent to a service.
        </p>

        {/* Edge AI & Offline Outbox Status Sub-Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 text-slate-400">
            {isOnline ? (
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <Wifi className="size-3.5" /> Edge Network Online
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
                <WifiOff className="size-3.5" /> Offline Mode (Edge DSP Active)
              </span>
            )}
            <span className="text-slate-600">·</span>
            <span>Local Outbox: <strong className="text-cyan-300">{queue.length} item(s)</strong></span>
          </div>

          <div className="flex items-center gap-2">
            {queue.length > 0 && (
              <button
                type="button"
                onClick={handleClearOutbox}
                className="flex items-center gap-1 text-slate-400 hover:text-rose-400 transition-colors px-2 py-1"
              >
                <Trash2 className="size-3" /> Clear
              </button>
            )}
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={syncing}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-3 py-1.5 text-xs text-cyan-300 hover:bg-cyan-950/60 transition-colors"
            >
              <RefreshCw className={cn("size-3", syncing && "animate-spin")} />
              Sync Outbox
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
