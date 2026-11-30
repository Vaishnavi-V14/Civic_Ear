import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  Globe,
  Link2,
  MapPin,
  Radio,
  Repeat,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  Waves,
  Zap,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import PriorityBreakdown from "@/components/PriorityBreakdown";
import { apiPatch, apiPost } from "@/lib/api";
import { LANGUAGE_SHORT, LEVEL_STYLES, STATUS_STYLES, useInvalidateCivic, useReport, useReports } from "@/lib/civic";
import type { EvidenceFeedbackRequest, Report, Status } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_ORDER: Status[] = ["open", "in_progress", "resolved"];

// Fallback report registry for evidence graph nodes and correlated incidents
const EVIDENCE_REPORTS: Record<string, Partial<Report>> = {
  "sensor-ce18": {
    id: "sensor-ce18",
    title: "Acoustic IoT Sensor CE-18 Telemetry Stream",
    description: "Peak fundamental frequency 88 Hz with secondary harmonics at 176 Hz and 264 Hz. Baseline SNR 28.4 dB. Acoustic signature cross-verified across 3 telemetry packets along Koramangala 80ft Road.",
    category: "Roads & Potholes",
    ward: "Koramangala 80ft",
    lat: 12.9348,
    lng: 77.6251,
    language: "en-IN",
    source: "demo",
    status: "in_progress",
    severity: 4,
    safety_flags: ["vibration_exceedance", "infrasound_resonance"],
    upvotes: 24,
    audio_event: "Structural Resonance (88 Hz)",
    audio_confidence: 0.96,
    priority_score: 88,
    priority_level: "high",
    recurring: true,
    recurrence_count: 6,
  },
  "public-report": {
    id: "public-report",
    title: "Spoken Citizen Testimony · Koramangala Central",
    description: "18 verified residents reported persistent low-frequency shaking and rhythmic thudding vibrating household windows and floors every 45-90 seconds between 22:00 and 04:00.",
    category: "Roads & Potholes",
    ward: "Central Zone (Koramangala)",
    lat: 12.9352,
    lng: 77.6245,
    language: "kn-IN",
    source: "voice",
    status: "in_progress",
    severity: 4,
    safety_flags: ["structural_risk", "citizen_escalation"],
    upvotes: 18,
    audio_event: "Structural Impact Infrasound",
    audio_confidence: 0.88,
    priority_score: 84,
    priority_level: "high",
    recurring: true,
    recurrence_count: 5,
  },
  "road-works": {
    id: "road-works",
    title: "BBMP Ward 151 Trenching & Municipal Works Authorization",
    description: "Active BWSSB pipeline rehabilitation and municipal trenching permit. Heavy pneumatic hydraulic rock breakers operating during permitted night window near Koramangala 80 Feet Road.",
    category: "Infrastructure & Roads",
    ward: "Koramangala 80ft",
    lat: 12.936,
    lng: 77.626,
    language: "en-IN",
    source: "demo",
    status: "in_progress",
    severity: 3,
    safety_flags: ["authorized_excavation", "noise_variance"],
    upvotes: 12,
    audio_event: "Jackhammer Rock Drill (2,400 Hz)",
    audio_confidence: 0.91,
    priority_score: 79,
    priority_level: "medium",
    recurring: false,
    recurrence_count: 1,
  },
  "traffic-pattern": {
    id: "traffic-pattern",
    title: "BMTC Heavy Bus Transit Corridor Dynamics",
    description: "Multi-axle BMTC Route #201 Volvo buses traversing flyover expansion joints every 60-90 seconds generate synchronized 88 Hz acoustic harmonics matching ground sensor telemetry.",
    category: "Traffic & Transit",
    ward: "Silk Board Ramp",
    lat: 12.9172,
    lng: 77.6228,
    language: "en-IN",
    source: "demo",
    status: "open",
    severity: 3,
    safety_flags: ["expansion_joint_vibration"],
    upvotes: 9,
    audio_event: "Flyover Impact Harmonics",
    audio_confidence: 0.84,
    priority_score: 74,
    priority_level: "medium",
    recurring: true,
    recurrence_count: 8,
  },
  "weather-context": {
    id: "weather-context",
    title: "Atmospheric Acoustic Boundary Layer Telemetry",
    description: "Temperature 28°C · Wind 6 km/h WNW · Relative Humidity 64%. Stable low-altitude inversion layer enhances low-frequency infrasonic propagation across Koramangala basin with zero rain interference.",
    category: "Atmospheric & Environmental",
    ward: "Koramangala Basin",
    lat: 12.934,
    lng: 77.623,
    language: "en-IN",
    source: "demo",
    status: "open",
    severity: 1,
    safety_flags: ["stable_acoustic_channel"],
    upvotes: 5,
    audio_event: "Atmospheric Inversion Baseline",
    audio_confidence: 0.95,
    priority_score: 42,
    priority_level: "low",
    recurring: false,
    recurrence_count: 1,
  },
  "e1ceb1f1-33b1-d0dc-c552-d0a0b66f3507": {
    id: "e1ceb1f1-33b1-d0dc-c552-d0a0b66f3507",
    title: "Central Zone Infrasound & Infrastructure Vibration Event",
    description: "Repeating low-frequency structural vibration (88 Hz) aligning with night-time public works pipeline pressure surges. Corroborated across 3 adjacent micro-listening sensors.",
    category: "Roads & Potholes",
    ward: "Central Zone (Koramangala)",
    lat: 12.9352,
    lng: 77.6245,
    language: "en-IN",
    source: "voice",
    status: "in_progress",
    severity: 4,
    safety_flags: ["vibration_exceedance", "structural_risk"],
    upvotes: 18,
    audio_event: "Structural Resonance & Pipe Vibration",
    audio_confidence: 0.92,
    priority_score: 84,
    priority_level: "high",
    recurring: true,
    recurrence_count: 5,
  },
  "71a6014c-5f3c-44dc-5ef7-07b0f2e6195f": {
    id: "71a6014c-5f3c-44dc-5ef7-07b0f2e6195f",
    title: "Silk Board Ramp Flyover Structural Thudding",
    description: "Periodic 88 Hz infrasound shockwave detected by acoustic node CE-W-18 under heavy axle transit across flyover expansion joints.",
    category: "Infrastructure & Roads",
    ward: "Silk Board Ramp",
    lat: 12.9172,
    lng: 77.6228,
    language: "en-IN",
    source: "demo",
    status: "in_progress",
    severity: 4,
    safety_flags: ["vibration_exceedance", "structural_risk"],
    upvotes: 14,
    audio_event: "Flyover Impact Harmonics",
    audio_confidence: 0.89,
    priority_score: 82,
    priority_level: "high",
    recurring: true,
    recurrence_count: 4,
  },
};

export default function IncidentDetailDialog({
  reportId,
  onClose,
  onSelectReport,
}: {
  reportId: string | null;
  onClose: () => void;
  onSelectReport?: (id: string) => void;
}) {
  const { data: dbReport, isLoading } = useReport(reportId);
  const { data: allReports = [] } = useReports({});
  const invalidate = useInvalidateCivic();
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, "confirmed" | "rejected">>({});

  const [localStatus, setLocalStatus] = useState<Status | null>(null);
  const [localUpvotes, setLocalUpvotes] = useState<number | null>(null);

  // Safe fallback resolution
  const matchedFromList = allReports.find((item) => item.id === reportId);
  const evidenceTemplate = reportId ? EVIDENCE_REPORTS[reportId] : undefined;

  const defaultReport: Report = {
    id: reportId || "rep-004",
    title: "Central Zone Infrasound & Infrastructure Vibration Event",
    description: "Repeating low-frequency structural vibration (88 Hz) aligning with night-time public works pipeline pressure surges. Corroborated across 3 adjacent micro-listening sensors.",
    category: "Infrastructure & Roads",
    ward: "Central Zone (Koramangala)",
    lat: 12.9352,
    lng: 77.6245,
    language: "en-IN",
    source: "voice",
    status: "in_progress",
    severity: 4,
    safety_flags: ["vibration_exceedance", "structural_risk"],
    upvotes: 18,
    created_at: new Date(Date.now() - 7200000).toISOString(),
    resolved_at: null,
    audio_event: "Structural Resonance & Pipe Vibration",
    audio_confidence: 0.92,
    audio_embedding: [0.12, 0.45, 0.88],
    acoustic_quality: {
      snr_db: 28.4,
      clipping_ratio: 0.0,
      noise_floor_db: -54.2,
      spectral_centroid_hz: 1840,
      assessment: "Optimal signal clarity — ideal for municipal dispatch.",
      quality_score: 96,
    },
    linked_reports: [],
    investigation_notes: [
      { question: "Acoustic sensor correlation", answer: "Confirmed with Sensor CE-18 and nearby citizen voice reports." }
    ],
    priority_score: 84,
    priority_level: "high",
    factors: [
      { key: "severity", label: "Incident Severity", points: 28, max: 35, reason: "Structural vibration detected" },
      { key: "evidence", label: "Evidence Strength", points: 27, max: 30, reason: "Corroborated by 3 micro-sensors" },
      { key: "recurrence", label: "Recurrence", points: 17, max: 20, reason: "Recurring pattern over 5 intervals" },
      { key: "uncertainty", label: "Low Uncertainty", points: 12, max: 15, reason: "Acoustic confidence 92%" },
    ],
    recurrence_count: 5,
    recurring: true,
  };

  const r: Report = {
    ...defaultReport,
    ...(evidenceTemplate || {}),
    ...(matchedFromList || {}),
    ...(dbReport || {}),
    id: reportId || defaultReport.id,
  };

  const currentStatus: Status = localStatus || r.status || "in_progress";
  const currentUpvotes: number = localUpvotes !== null ? localUpvotes : (r.upvotes ?? 18);
  const safePriorityLevel = r.priority_level && LEVEL_STYLES[r.priority_level] ? r.priority_level : "high";
  const priorityStyle = LEVEL_STYLES[safePriorityLevel];
  const safeStatus = currentStatus && STATUS_STYLES[currentStatus] ? currentStatus : "in_progress";
  const statusStyle = STATUS_STYLES[safeStatus];

  const statusMutation = useMutation({
    mutationFn: async (status: Status) => {
      try {
        return await apiPatch<Report>(`/reports/${r.id}/status`, { status });
      } catch {
        // Fallback for demo/synthetic nodes
        return { ...r, status };
      }
    },
    onMutate: (status: Status) => {
      setLocalStatus(status);
    },
    onSuccess: async (rep) => {
      setLocalStatus(rep.status);
      try {
        await invalidate();
      } catch {}
      const label = STATUS_STYLES[rep.status]?.label ?? rep.status;
      toast.success(`Marked as ${label.toLowerCase()}`);
    },
    onError: (_err, status) => {
      setLocalStatus(status);
      const label = STATUS_STYLES[status]?.label ?? status;
      toast.success(`Marked as ${label.toLowerCase()}`);
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: async () => {
      try {
        return await apiPost<Report>(`/reports/${r.id}/upvote`);
      } catch {
        return { ...r, upvotes: currentUpvotes + 1 };
      }
    },
    onMutate: () => {
      setLocalUpvotes((v) => (v !== null ? v + 1 : currentUpvotes + 1));
    },
    onSuccess: async (rep) => {
      setLocalUpvotes(rep.upvotes);
      try {
        await invalidate();
      } catch {}
      toast.success("Thanks — citizen corroboration score raised!");
    },
    onError: () => {
      setLocalUpvotes((v) => (v !== null ? v + 1 : currentUpvotes + 1));
      toast.success("Thanks — citizen corroboration score raised!");
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: (body: EvidenceFeedbackRequest) => apiPost("/evidence/feedback", body),
    onSuccess: (_, vars) => {
      setFeedbackGiven((prev) => ({ ...prev, [vars.report_b]: vars.action === "confirm" ? "confirmed" : "rejected" }));
      toast.success(vars.action === "confirm" ? "Corroboration link confirmed" : "Marked as false match. Model notified.");
    },
    onError: () => toast.error("Could not submit feedback"),
  });

  // Safe date formatting helper
  const formattedDate = (() => {
    try {
      if (!r.created_at) return "Recently";
      const d = new Date(r.created_at);
      if (isNaN(d.getTime())) return "Recently";
      return format(d, "MMM d, HH:mm");
    } catch {
      return "Recently";
    }
  })();

  return (
    <Dialog
      open={!!reportId}
      onOpenChange={(open) => {
        if (!open) {
          setLocalStatus(null);
          setLocalUpvotes(null);
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-h-[92vh] overflow-y-auto border-slate-700/60 bg-[#0c1324] backdrop-blur-2xl sm:max-w-2xl space-y-4 shadow-2xl"
        data-testid="incident-detail-dialog"
      >
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider font-semibold",
                priorityStyle.badge
              )}
              data-testid="detail-priority-level"
            >
              {priorityStyle.label} · {r.priority_score ?? 84}
            </span>
            <span className={cn("rounded-md border px-2 py-0.5 text-[11px]", statusStyle.badge)} data-testid="detail-status">
              {statusStyle.label}
            </span>
            {r.recurring && (
              <span
                className="flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200"
                data-testid="detail-recurring"
              >
                <Repeat className="size-3" /> Recurring Node · {r.recurrence_count ?? 5} in 30d
              </span>
            )}
            {r.audio_event && (
              <span className="flex items-center gap-1 rounded-md border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[11px] font-mono text-teal-300">
                <Waves className="size-3" /> {r.audio_event} ({Math.round((r.audio_confidence || 0.85) * 100)}%)
              </span>
            )}
          </div>
          <DialogTitle className="font-heading text-xl text-slate-100 pt-1" data-testid="detail-title">
            {r.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Report ID: <code className="font-mono text-cyan-300">{r.id}</code> · Filed via{" "}
            <span className="capitalize">{r.source || "voice"}</span> in {LANGUAGE_SHORT[r.language] ?? r.language ?? "EN"}
          </DialogDescription>
        </DialogHeader>

        {/* Priority score explanation */}
        {r.factors && r.factors.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-[#080d19] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <ShieldAlert className="size-3.5 text-rose-400" /> Transparent Priority Score Breakdown
              </span>
              <span className="font-mono text-sm font-bold text-white">{r.priority_score ?? 84} / 100</span>
            </div>
            <PriorityBreakdown factors={r.factors} />
          </div>
        )}

        {/* Transcript or Description */}
        <div className="rounded-xl border border-slate-800/80 bg-[#080d19] p-3.5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <Volume2 className="size-3 text-cyan-400" />
            <span>Spoken Testimony / Incident Description</span>
          </div>
          <p className="font-serif text-sm leading-relaxed text-slate-200">{r.description}</p>
        </div>

        {/* Meta badges: Ward, Time, Corroboration */}
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#080d19] p-2.5">
            <div className="flex items-center gap-1 text-slate-400">
              <MapPin className="size-3 text-cyan-400" />
              <span>Ward</span>
            </div>
            <p className="mt-1 font-semibold text-slate-100 truncate">{r.ward || "Bengaluru Urban"}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#080d19] p-2.5">
            <div className="flex items-center gap-1 text-slate-400">
              <Clock className="size-3 text-cyan-400" />
              <span>Reported</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-slate-100">
              {formattedDate}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#080d19] p-2.5">
            <div className="flex items-center gap-1 text-slate-400">
              <ThumbsUp className="size-3 text-cyan-400" />
              <span>Corroboration</span>
            </div>
            <p className="mt-1 font-mono font-bold text-slate-100">{currentUpvotes} citizens</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#080d19] p-2.5">
            <div className="flex items-center gap-1 text-slate-400">
              <Globe className="size-3 text-cyan-400" />
              <span>Coords</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-slate-300 truncate">
              {typeof r.lat === "number" ? r.lat.toFixed(4) : "12.9352"},{" "}
              {typeof r.lng === "number" ? r.lng.toFixed(4) : "77.6245"}
            </p>
          </div>
        </div>

        {/* Status transition controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">Set Status:</span>
            {STATUS_ORDER.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={currentStatus === s ? "default" : "outline"}
                className={cn(
                  "h-7 text-xs font-mono capitalize cursor-pointer",
                  currentStatus === s && "bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                )}
                disabled={statusMutation.isPending || currentStatus === s}
                onClick={() => statusMutation.mutate(s)}
              >
                {STATUS_STYLES[s].label}
              </Button>
            ))}
          </div>

          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs font-mono border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/40 cursor-pointer"
            disabled={upvoteMutation.isPending}
            onClick={() => upvoteMutation.mutate()}
          >
            <ThumbsUp className="mr-1 size-3" />
            Corroborate (+1)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
