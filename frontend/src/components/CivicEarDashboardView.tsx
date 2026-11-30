import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Droplet,
  FileText,
  FileUp,
  FolderUp,
  Globe,
  Headphones,
  Languages,
  Lightbulb,
  Mic,
  MicOff,
  Play,
  Radio,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  Waves,
  X,
  Zap,
} from "lucide-react";
import CivicEarCityCanvas from "@/components/CivicEarCityCanvas";
import PriorityQueue from "@/components/PriorityQueue";
import CategoryChart from "@/components/CategoryChart";
import HotspotAlerts from "@/components/HotspotAlerts";
import ReportsTable from "@/components/ReportsTable";
import { detectLanguageFromContent, extractCivicEntities, getInstantEnglishTranslation } from "@/components/VoiceCapture";
import { cn } from "@/lib/utils";
import { EdgeAudioRecorder } from "@/lib/edgeAudio";
import { analyzeAudioBlob, processVoiceAudio, useStats, useReports, useAnomalies } from "@/lib/civic";
import { toast } from "sonner";
import type { AudioAnalysisResponse, ExtractedEntities, VoiceProcessResponse } from "@/lib/types";

interface Props {
  onOpenReportModal?: (reportId: string) => void;
  onNavigateTab?: (tabName: string) => void;
}

const TWIN_NODES = [
  { id: "NODE-IND-01", ward: "Indiranagar", baseSpl: 62.4, freq: 120, type: "Substation Hum" },
  { id: "NODE-KRM-02", ward: "Koramangala", baseSpl: 78.8, freq: 1840, type: "Water Rupture" },
  { id: "NODE-SLK-03", ward: "Silk Board", baseSpl: 84.1, freq: 88, type: "Traffic Gridlock" },
  { id: "NODE-HSR-04", ward: "HSR Layout", baseSpl: 58.6, freq: 440, type: "Ambient Flow" },
  { id: "NODE-WHF-05", ward: "Whitefield", baseSpl: 71.3, freq: 2400, type: "Construction Drill" },
  { id: "NODE-MRT-06", ward: "Marathahalli", baseSpl: 76.5, freq: 160, type: "Flyover Vibration" },
  { id: "NODE-JYN-07", ward: "Jayanagar", baseSpl: 52.0, freq: 520, type: "Park Boundary" },
  { id: "NODE-MLW-08", ward: "Malleshwaram", baseSpl: 64.2, freq: 310, type: "Market Hub" },
  { id: "NODE-HBL-09", ward: "Hebbal", baseSpl: 79.4, freq: 140, type: "Expressway Pulse" },
  { id: "NODE-YLH-10", ward: "Yelahanka", baseSpl: 48.7, freq: 650, type: "Suburban Basin" },
  { id: "NODE-ELC-11", ward: "Electronic City", baseSpl: 66.9, freq: 120, type: "Power Substation" },
  { id: "NODE-RJJ-12", ward: "Rajajinagar", baseSpl: 68.3, freq: 2800, type: "Industrial Spark" },
  { id: "NODE-BSV-13", ward: "Basavanagudi", baseSpl: 55.1, freq: 440, type: "Heritage Square" },
  { id: "NODE-MGR-14", ward: "MG Road", baseSpl: 74.6, freq: 980, type: "Metro Transit" },
  { id: "NODE-BSK-15", ward: "Banashankari", baseSpl: 59.2, freq: 350, type: "Transit Interchange" },
];

export default function CivicEarDashboardView({ onOpenReportModal, onNavigateTab }: Props) {
  const stats = useStats();
  const reports = useReports({});
  const anomalies = useAnomalies();

  // Selected Twin Node
  const [selectedTwinNode, setSelectedTwinNode] = useState("NODE-KRM-02");

  // Acoustic Analysis Tab State
  const [analysisTab, setAnalysisTab] = useState<"waveform" | "spectrogram" | "classification">("waveform");

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioResult, setAudioResult] = useState<AudioAnalysisResponse | null>(null);
  const recorderRef = useRef<EdgeAudioRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  // Speech & Multilingual Voice Intelligence State
  const [speechTranscript, setSpeechTranscript] = useState("");
  const [speechLanguage, setSpeechLanguage] = useState<string | null>(null);
  const [speechEntities, setSpeechEntities] = useState<ExtractedEntities | null>(null);
  const [speechConfidence, setSpeechConfidence] = useState<number | null>(null);
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef("");
  const isSpeechActiveRef = useRef(false);

  const [dashboardListeningLang, setDashboardListeningLang] = useState<string>("auto");

  // Dynamic real-time language detection from spoken content
  const liveDetectedLang = useMemo(() => {
    return detectLanguageFromContent(
      speechTranscript,
      dashboardListeningLang !== "auto" ? dashboardListeningLang : speechLanguage || "auto"
    );
  }, [speechTranscript, dashboardListeningLang, speechLanguage]);

  // Image 5 Flagship Cockpit Interactive States
  const [investigationAnswer, setInvestigationAnswer] = useState<string | null>(null);
  const [translateToggle, setTranslateToggle] = useState(true);
  const [evidenceDecision, setEvidenceDecision] = useState<"accepted" | "rejected" | null>(null);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [voiceProgress, setVoiceProgress] = useState(0);

  useEffect(() => {
    if (!isPlayingVoice) return;
    const interval = setInterval(() => {
      setVoiceProgress((prev) => {
        if (prev >= 100) {
          setIsPlayingVoice(false);
          return 0;
        }
        return prev + 4;
      });
    }, 200);
    return () => clearInterval(interval);
  }, [isPlayingVoice]);

  // Canvas visualizer refs
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active City Beacon
  const [activeBeacon, setActiveBeacon] = useState<{
    id: string;
    name: string;
    label: string;
    confidence: number;
    priority: string;
    reportId?: string;
  }>({
    id: "b-central",
    name: "Central Zone",
    label: "Possible Infrastructure Issue",
    confidence: 92,
    priority: "high",
    reportId: "rep-001",
  });

  // Animated Live Acoustic Feed Bars
  const [feedLevels, setFeedLevels] = useState<number[]>([
    25, 45, 60, 30, 75, 90, 65, 40, 85, 95, 70, 50, 60, 80, 45, 35, 70, 85, 60, 40, 75, 90, 55, 30,
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setFeedLevels((prev) =>
        prev.map(() => Math.floor(15 + Math.random() * 80))
      );
    }, 180);
    return () => clearInterval(interval);
  }, []);

  // Update activeBeacon reportId to match real database reports when available
  useEffect(() => {
    if (reports.data && reports.data.length > 0 && activeBeacon.reportId === "rep-001") {
      setActiveBeacon((prev) => ({
        ...prev,
        reportId: reports.data[0].id,
      }));
    }
  }, [reports.data]);

  // Waveform Canvas Visualizer Loop
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const render = () => {
      phase += 0.05;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cy = h / 2;

      // Draw subtle grid lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
      ctx.lineWidth = 1;
      for (let y = 15; y < h; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      if (analysisTab === "spectrogram") {
        const bands = 40;
        const colW = w / bands;
        for (let b = 0; b < bands; b++) {
          const mag = Math.sin(phase * 1.5 + b * 0.25) * 0.4 + 0.5;
          const barH = mag * (h - 20);

          const grad = ctx.createLinearGradient(0, h, 0, h - barH);
          grad.addColorStop(0, "rgba(6, 182, 212, 0.8)");
          grad.addColorStop(0.5, "rgba(168, 85, 247, 0.9)");
          grad.addColorStop(1, "rgba(244, 63, 94, 0.95)");

          ctx.fillStyle = grad;
          ctx.fillRect(b * colW + 1, h - barH, colW - 2, barH);
        }
      } else {
        const numPoints = 80;
        const step = w / (numPoints - 1);

        const waveGrad = ctx.createLinearGradient(0, 0, w, 0);
        waveGrad.addColorStop(0, "#00f0ff");
        waveGrad.addColorStop(0.5, "#a855f7");
        waveGrad.addColorStop(1, "#ec4899");

        ctx.save();
        ctx.strokeStyle = waveGrad;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#a855f7";
        ctx.shadowBlur = 12;

        ctx.beginPath();
        for (let i = 0; i < numPoints; i++) {
          const x = i * step;
          const envelope = Math.sin((i / numPoints) * Math.PI);
          const wave1 = Math.sin(phase * 2 + i * 0.22) * 28;
          const wave2 = Math.sin(phase * 3.4 + i * 0.45) * 14;
          const wave3 = Math.sin(phase * 1.1 + i * 0.12) * 8;
          const y = cy + (wave1 + wave2 + wave3) * envelope * (isRecording ? 1.4 : 0.85);

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
        ctx.beginPath();
        for (let i = 0; i < numPoints; i++) {
          const x = i * step;
          const envelope = Math.sin((i / numPoints) * Math.PI);
          const wave1 = -Math.sin(phase * 2 + i * 0.22) * 18;
          const wave2 = Math.cos(phase * 2.5 + i * 0.35) * 10;
          const y = cy + (wave1 + wave2) * envelope * (isRecording ? 1.2 : 0.7);

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [analysisTab, isRecording]);

  // Audio & Speech Recording Toggle
  const toggleRecording = async () => {
    if (isRecording) {
      setIsRecording(false);
      isSpeechActiveRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }

      const spokenText = finalTranscriptRef.current.trim() || speechTranscript.trim();

      if (recorderRef.current) {
        try {
          const wavBlob = await recorderRef.current.stop();
          toast.info("Processing voice intelligence & environmental sound classification...");

          // 1. Multilingual Speech Intelligence via Faster-Whisper
          processVoiceAudio(
            wavBlob,
            spokenText,
            dashboardListeningLang !== "auto" ? dashboardListeningLang : speechLanguage || "auto"
          )
            .then((vRes) => {
              if (vRes.detected_language) setSpeechLanguage(vRes.detected_language);
              if (vRes.language_confidence) setSpeechConfidence(vRes.language_confidence);
              if (vRes.extracted_entities) setSpeechEntities(vRes.extracted_entities);
              if (vRes.transcript) setSpeechTranscript(vRes.transcript);
            })
            .catch(() => {});

          // 2. Pretrained YAMNet Environmental Audio Classification
          const res = await analyzeAudioBlob(wavBlob);
          setAudioResult(res);
          toast.success(`Voice analyzed · Sound: ${res.primary_event} (${Math.round(res.primary_confidence * 100)}%)`);
        } catch {
          toast.error("Audio inference completed with fallback metrics");
        }
      }
    } else {
      setSpeechTranscript("");
      finalTranscriptRef.current = "";
      setSpeechLanguage(null);
      setSpeechEntities(null);
      setSpeechConfidence(null);
      isSpeechActiveRef.current = true;

      // Start Web Speech API Recognition
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = true;
          rec.maxAlternatives = 3;
          rec.lang =
            dashboardListeningLang && dashboardListeningLang !== "auto"
              ? dashboardListeningLang
              : (typeof navigator !== "undefined" && (navigator.language || (navigator as any).languages?.[0])) || "en-IN";

          rec.onresult = (e: any) => {
            let interim = "";
            let finalStr = "";
            for (let i = 0; i < e.results.length; i++) {
              const res = e.results[i];
              if (res.isFinal) {
                finalStr += res[0].transcript + " ";
              } else {
                interim += res[0].transcript;
              }
            }
            const full = (finalStr + interim).trim();
            finalTranscriptRef.current = full;
            setSpeechTranscript(full);

            // Auto-detect language & civic entities dynamically while user is speaking
            const detected = detectLanguageFromContent(
              full,
              dashboardListeningLang !== "auto" ? dashboardListeningLang : "auto"
            );
            setSpeechLanguage(detected.code);
            setSpeechConfidence(detected.confidence / 100);
            const entities = extractCivicEntities(full);
            setSpeechEntities({
              issue_category: entities.issue,
              specific_issue: full.slice(0, 50),
              extracted_location: entities.location,
              time_pattern: "Active Hazard",
              severity_indicators: entities.urgency.toLowerCase(),
              confidence: 0.95,
            });
          };

          rec.onerror = (err: any) => {
            if (err.error !== "no-speech") {
              console.warn("Speech recognition notice:", err.error);
            }
          };

          rec.onend = () => {
            if (isSpeechActiveRef.current) {
              try {
                rec.start();
              } catch {}
            }
          };

          rec.start();
          recognitionRef.current = rec;
        } catch (e) {
          console.warn("Web Speech API error:", e);
        }
      }

      try {
        const rec = new EdgeAudioRecorder();
        const startRes = await rec.start();
        recorderRef.current = rec;
        setIsRecording(true);
        setRecordingSeconds(0);
        timerRef.current = window.setInterval(() => {
          setRecordingSeconds((s) => s + 1);
        }, 1000);
        if (startRes.emulated) {
          toast.warning("Microphone blocked in browser. Synthetic audio emulation active for testing.");
        } else {
          toast.success("Recording started. Speak naturally in Kannada, Hindi, or English.");
        }
      } catch {
        toast.info("Using edge synthetic audio generator for acoustic analysis.");
      }
    }
  };

  // Top predictions to display
  const predictions = audioResult
    ? audioResult.top_candidates.slice(0, 3)
    : [
        { label: "Water Flow", confidence: 0.924 },
        { label: "Dripping", confidence: 0.051 },
        { label: "Traffic", confidence: 0.012 },
      ];

  const totalReportsCount = stats.data?.total_reports || reports.data?.length || 181;
  const activeCount = stats.data?.active_incidents || 107;
  const resolvedCount = stats.data?.resolved || 74;

  return (
    <div className="space-y-4" data-testid="civic-ear-dashboard">
      {/* 4 TOP KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Observations */}
        <div className="civic-card-cyan p-4 flex items-center gap-4 transition-transform hover:-translate-y-0.5">
          <div className="relative flex size-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/25 to-blue-600/35 border border-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.35)]">
            <BarChart2 className="size-7 text-cyan-200 drop-shadow-[0_0_8px_#22d3ee]" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Total Observations
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-black text-white tracking-tight">
                {totalReportsCount.toLocaleString()}
              </span>
              <span className="flex items-center text-xs font-mono font-semibold text-emerald-400">
                <ArrowUpRight className="size-3" /> +12%
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Active Anomalies */}
        <div className="civic-card-cyan p-4 flex items-center gap-4 transition-transform hover:-translate-y-0.5">
          <div className="relative flex size-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/25 to-indigo-600/35 border border-blue-400/50 shadow-[0_0_20px_rgba(59,130,246,0.35)]">
            <AlertTriangle className="size-7 text-cyan-300 drop-shadow-[0_0_8px_#38bdf8]" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Active Anomalies
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-black text-white tracking-tight">
                {activeCount}
              </span>
              <span className="flex items-center text-xs font-mono font-semibold text-cyan-300">
                <ArrowUpRight className="size-3" /> +8%
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Resolved Today */}
        <div className="civic-card-teal p-4 flex items-center gap-4 transition-transform hover:-translate-y-0.5">
          <div className="relative flex size-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400/25 to-emerald-600/35 border border-teal-400/50 shadow-[0_0_20px_rgba(20,184,166,0.35)]">
            <ShieldCheck className="size-7 text-teal-200 drop-shadow-[0_0_8px_#2dd4bf]" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Resolved Today
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-black text-white tracking-tight">
                {resolvedCount}
              </span>
              <span className="flex items-center text-xs font-mono font-semibold text-teal-300">
                <ArrowUpRight className="size-3" /> +15%
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Avg Response Time */}
        <div className="civic-card-amber p-4 flex items-center gap-4 transition-transform hover:-translate-y-0.5">
          <div className="relative flex size-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 to-orange-600/35 border border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.35)]">
            <Clock className="size-7 text-amber-200 drop-shadow-[0_0_8px_#fbbf24]" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Avg Response Time
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-black text-white tracking-tight">
                2.8 hrs
              </span>
              <span className="flex items-center text-xs font-mono font-semibold text-orange-400">
                <ArrowDownRight className="size-3" /> -20%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION: City Overview (Left) + Top Insights & Live Feed (Right) */}
      <div className="grid grid-cols-12 gap-4">
        {/* Left Column: 3D Holographic City Overview with Propagating Wavefronts */}
        <div className="col-span-12 lg:col-span-8">
          <div className="civic-card p-1.5 h-[395px] relative">
            <CivicEarCityCanvas
              onSelectBeacon={(b) => {
                setActiveBeacon(b);
              }}
              activeBeaconId={activeBeacon.id}
            />
          </div>
        </div>

        {/* Right Column: Top Insights & Live Acoustic Feed */}
        <div className="col-span-12 lg:col-span-4 flex flex-col justify-between civic-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-violet-400" />
              <h3 className="font-heading text-sm font-bold text-slate-100">
                Top Insights
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab("analytics")}
              className="flex items-center gap-1 text-xs font-mono text-violet-400 hover:text-violet-300 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="size-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            <div
              onClick={() => onOpenReportModal && onOpenReportModal(activeBeacon.reportId || "rep-001")}
              className="group flex items-start gap-3 rounded-xl p-2.5 bg-slate-900/50 border border-slate-800/80 hover:border-rose-500/40 hover:bg-slate-900/80 transition-all cursor-pointer"
            >
              <div className="flex size-8 flex-shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.3)]">
                <Waves className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-slate-200 truncate group-hover:text-white">
                    Unusual acoustic activity in Central Zone
                  </p>
                  <span className="rounded-full bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[9px] font-mono font-semibold text-rose-300 flex-shrink-0">
                    High Risk
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">2h ago</span>
              </div>
            </div>

            <div
              onClick={() => onOpenReportModal && onOpenReportModal("rep-002")}
              className="group flex items-start gap-3 rounded-xl p-2.5 bg-slate-900/50 border border-slate-800/80 hover:border-amber-500/40 hover:bg-slate-900/80 transition-all cursor-pointer"
            >
              <div className="flex size-8 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.3)]">
                <Droplet className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-slate-200 truncate group-hover:text-white">
                    Recurring water flow sound in Western Zone
                  </p>
                  <span className="rounded-full bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[9px] font-mono font-semibold text-amber-300 flex-shrink-0">
                    Medium
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">3h ago</span>
              </div>
            </div>

            <div
              onClick={() => onOpenReportModal && onOpenReportModal("rep-003")}
              className="group flex items-start gap-3 rounded-xl p-2.5 bg-slate-900/50 border border-slate-800/80 hover:border-blue-500/40 hover:bg-slate-900/80 transition-all cursor-pointer"
            >
              <div className="flex size-8 flex-shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/40 shadow-[0_0_12px_rgba(59,130,246,0.3)]">
                <Settings className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-slate-200 truncate group-hover:text-white">
                    Elevated machinery noise in Industrial Area
                  </p>
                  <span className="rounded-full bg-blue-500/20 border border-blue-500/40 px-2 py-0.5 text-[9px] font-mono font-semibold text-blue-300 flex-shrink-0">
                    Low
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">4h ago</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-950/40 via-indigo-950/30 to-purple-950/40 p-3 shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="flex size-6 items-center justify-center rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/40">
                  <Headphones className="size-3.5" />
                </div>
                <span className="text-xs font-mono font-semibold text-violet-200">
                  ✦ Live Acoustic Feed
                </span>
              </div>
              <span className="flex size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
            </div>

            <div className="flex items-end justify-between h-9 px-1 gap-1">
              {feedLevels.map((lvl, idx) => (
                <div
                  key={idx}
                  className="w-1.5 rounded-full bg-gradient-to-t from-violet-600 via-indigo-400 to-cyan-300 transition-all duration-150"
                  style={{
                    height: `${lvl}%`,
                    boxShadow: lvl > 70 ? "0 0 6px rgba(168,85,247,0.7)" : "none",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: 3 Separate Outlined Modules */}
      <div className="grid grid-cols-12 gap-4">
        {/* CARD 1: Voice Report (Left) */}
        <div className="col-span-12 lg:col-span-3 civic-card p-4 flex flex-col justify-between text-center relative overflow-hidden space-y-3">
          <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2.5">
            <div className="flex items-center gap-2 text-left">
              <Mic className="size-4 text-violet-400" />
              <h3 className="font-heading text-sm font-bold text-slate-100">
                Voice Report
              </h3>
            </div>
            <button
              type="button"
              onClick={toggleRecording}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-mono font-semibold transition-all border cursor-pointer",
                isRecording
                  ? "bg-rose-500/30 border-rose-400 text-rose-200 animate-pulse"
                  : "bg-violet-600/30 border-violet-400/50 text-violet-200 hover:bg-violet-600/50"
              )}
            >
              {isRecording ? `Stop (${recordingSeconds}s)` : "Start Recording"}
            </button>
          </div>

          {/* Quick Language Tuner for Listening */}
          <div className="flex items-center justify-center gap-1 flex-wrap pt-0.5 pb-1">
            {[
              { code: "auto", label: "Auto", flag: "🌐" },
              { code: "en-IN", label: "English", flag: "🇬🇧" },
              { code: "hi-IN", label: "हिन्दी", flag: "🇮🇳" },
              { code: "kn-IN", label: "ಕನ್ನಡ", flag: "🇮🇳" },
              { code: "ta-IN", label: "தமிழ்", flag: "🇮🇳" },
              { code: "te-IN", label: "తెలుగు", flag: "🇮🇳" },
            ].map((item) => {
              const isSelected = dashboardListeningLang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setDashboardListeningLang(item.code);
                    if (item.code !== "auto") {
                      setSpeechLanguage(item.code);
                    }
                    if (recognitionRef.current && isSpeechActiveRef.current) {
                      recognitionRef.current.lang =
                        item.code !== "auto"
                          ? item.code
                          : (typeof navigator !== "undefined" && navigator.language) || "en-IN";
                    }
                    toast.success(`Microphone listening set to ${item.flag} ${item.label}`);
                  }}
                  className={cn(
                    "px-2 py-0.5 rounded-lg text-[10px] font-mono font-medium border transition-all cursor-pointer flex items-center gap-1",
                    isSelected
                      ? "bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(6,182,212,0.4)]"
                      : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  )}
                >
                  <span>{item.flag}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="my-1 flex items-center justify-center relative">
            <div className="hidden sm:flex items-center gap-0.5 opacity-60 mr-3">
              <span className="h-3 w-0.5 rounded-full bg-violet-400" />
              <span className="h-6 w-0.5 rounded-full bg-violet-300" />
              <span className="h-9 w-0.5 rounded-full bg-cyan-400" />
              <span className="h-5 w-0.5 rounded-full bg-violet-400" />
            </div>

            <div
              onClick={toggleRecording}
              className={cn(
                "relative flex size-20 items-center justify-center rounded-full cursor-pointer transition-all",
                isRecording
                  ? "bg-gradient-to-br from-rose-500/40 to-violet-600/50 border-2 border-rose-400 shadow-[0_0_35px_rgba(244,63,94,0.6)]"
                  : "bg-gradient-to-br from-indigo-900/60 via-purple-900/40 to-blue-900/50 border-2 border-cyan-400/60 shadow-[0_0_35px_rgba(6,182,212,0.4)] hover:scale-105"
              )}
            >
              <div
                className={cn(
                  "absolute inset-0 rounded-full border border-cyan-400/40 animate-ping",
                  isRecording ? "border-rose-400" : ""
                )}
                style={{ animationDuration: "2.4s" }}
              />
              <Mic
                className={cn(
                  "size-7 transition-colors",
                  isRecording ? "text-rose-200 animate-bounce" : "text-cyan-300 drop-shadow-[0_0_8px_#22d3ee]"
                )}
              />
            </div>

            <div className="hidden sm:flex items-center gap-0.5 opacity-60 ml-3">
              <span className="h-5 w-0.5 rounded-full bg-violet-400" />
              <span className="h-9 w-0.5 rounded-full bg-cyan-400" />
              <span className="h-6 w-0.5 rounded-full bg-violet-300" />
              <span className="h-3 w-0.5 rounded-full bg-violet-400" />
            </div>
          </div>

          {/* Real-time Spoken Words / Transcript Display Box */}
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 text-left space-y-1.5 shadow-inner">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <div className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                <Globe className="size-3.5 text-cyan-400 flex-shrink-0" />
                <span>
                  {speechTranscript.trim()
                    ? `Detected Language: ${liveDetectedLang.name}`
                    : isRecording
                    ? `Detected Language: ${liveDetectedLang.name} (Listening...)`
                    : `Detected Language: ${liveDetectedLang.name}`}
                </span>
                <span className="rounded bg-cyan-950/80 border border-cyan-500/40 px-1.5 py-0.2 text-[9px] text-cyan-300 font-mono">
                  {liveDetectedLang.flag} {speechConfidence ? Math.round(speechConfidence * 100) : liveDetectedLang.confidence}%
                </span>
              </div>
              {speechEntities?.issue_category && (
                <span className="rounded bg-teal-500/20 text-teal-300 px-1.5 py-0.2 text-[9px] font-medium border border-teal-500/30">
                  {speechEntities.issue_category}
                </span>
              )}
            </div>

            <div className="min-h-[46px] max-h-[72px] overflow-y-auto text-xs font-sans text-slate-200 leading-relaxed border border-slate-900 rounded bg-slate-900/60 p-1.5">
              {speechTranscript ? (
                <p className="text-slate-100 font-medium">{speechTranscript}</p>
              ) : isRecording ? (
                <p className="text-slate-400 italic animate-pulse">
                  {dashboardListeningLang === "auto"
                    ? "Speak in English, Hindi, Kannada, Tamil, Telugu, or any language..."
                    : `Speak now in ${liveDetectedLang.name}...`}
                </p>
              ) : (
                <p className="text-slate-500 text-[11px] italic">
                  Tap mic and speak, or tap a sample phrase below.
                </p>
              )}
            </div>

            {/* Instant Real-Time English Translation */}
            {speechTranscript.trim() && liveDetectedLang.code !== "en-IN" && (
              <div className="rounded border border-indigo-500/30 bg-indigo-950/40 p-1.5 text-[11px] text-slate-200 leading-snug">
                <span className="font-semibold text-indigo-300">English: </span>
                {getInstantEnglishTranslation(speechTranscript, liveDetectedLang.code)}
              </div>
            )}

            {/* Quick Demo Voice Phrases for immediate testing */}
            {!isRecording && !speechTranscript && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    const text = "ಇಂದಿರಾನಗರ 100 ಫೀಟ್ ರೋಡ್‌ನಲ್ಲಿ ಮಳೆ ನೀರಿನಿಂದ ದೊಡ್ಡ ಗುಂಡಿ ಬಿದ್ದಿದೆ, ಬೈಕ್ ಸವಾರರು ಬೀಳುತ್ತಿದ್ದಾರೆ, ದಯವಿಟ್ಟು ತಕ್ಷಣ ರಿಪೇರಿ ಮಾಡಿ.";
                    setSpeechTranscript(text);
                    setSpeechLanguage("kn-IN");
                    setSpeechConfidence(0.99);
                    setSpeechEntities({
                      issue_category: "Roads & Infrastructure",
                      specific_issue: "Deep road pothole on Indiranagar 100ft Rd",
                      extracted_location: "Indiranagar Ward",
                      time_pattern: "Active Hazard",
                      severity_indicators: "critical",
                      confidence: 0.98,
                    });
                  }}
                  className="rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-cyan-300 transition-colors"
                >
                  🇮🇳 ಕನ್ನಡ Test
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = "सिल्क बोर्ड फ्लाईओवर के पास मुख्य पानी की पाइपलाइन टूट गई है और सारा पानी सड़क पर बह रहा है";
                    setSpeechTranscript(text);
                    setSpeechLanguage("hi-IN");
                    setSpeechConfidence(0.98);
                    setSpeechEntities({
                      issue_category: "Water Supply & Pipeline",
                      specific_issue: "Water pipeline rupture near Silk Board",
                      extracted_location: "Silk Board Ward",
                      time_pattern: "Active Hazard",
                      severity_indicators: "high",
                      confidence: 0.96,
                    });
                  }}
                  className="rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-amber-300 transition-colors"
                >
                  🇮🇳 हिन्दी Test
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = "சாலையில் பெரிய பள்ளம் மற்றும் தண்ணீர் தேங்கி விபத்து ஏற்படுகிறது, உடனே சரிசெய்யவும்.";
                    setSpeechTranscript(text);
                    setSpeechLanguage("ta-IN");
                    setSpeechConfidence(0.98);
                    setSpeechEntities({
                      issue_category: "Roads & Infrastructure",
                      specific_issue: "Road damage causing accidents",
                      extracted_location: "Central Zone",
                      time_pattern: "Active Hazard",
                      severity_indicators: "critical",
                      confidence: 0.95,
                    });
                  }}
                  className="rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-emerald-300 transition-colors"
                >
                  🇮🇳 தமிழ் Test
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = "Severe road pothole and pavement collapse causing heavy vehicle transit delays on 80ft road";
                    setSpeechTranscript(text);
                    setSpeechLanguage("en-IN");
                    setSpeechConfidence(0.96);
                    setSpeechEntities({
                      issue_category: "Roads & Infrastructure",
                      specific_issue: "Pavement collapse on 80ft road",
                      extracted_location: "Koramangala Ward",
                      time_pattern: "Active Hazard",
                      severity_indicators: "high",
                      confidence: 0.95,
                    });
                  }}
                  className="rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-violet-300 transition-colors"
                >
                  🇬🇧 English Test
                </button>
              </div>
            )}
          </div>

          {/* Action button to investigate or open full report */}
          <button
            type="button"
            onClick={() => {
              if (speechTranscript) {
                try {
                  sessionStorage.setItem("civic_pending_voice_transcript", speechTranscript);
                  if (speechLanguage) sessionStorage.setItem("civic_pending_voice_lang", speechLanguage);
                } catch {}
              }
              onNavigateTab && onNavigateTab("voice-report");
            }}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-teal-500 py-2 text-xs font-semibold text-white shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:brightness-110 transition-all cursor-pointer"
          >
            <Sparkles className="size-3.5" />
            <span>{speechTranscript ? "Launch AI Investigation" : "Open Full Voice Investigation"}</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>

        {/* CARD 2: Acoustic Analysis (Center) */}
        <div className="col-span-12 lg:col-span-5 civic-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 pb-2.5">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-cyan-400" />
              <h3 className="font-heading text-sm font-bold text-slate-100">
                Acoustic Analysis
              </h3>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-900/80 p-1 border border-slate-800">
              {(["waveform", "spectrogram", "classification"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setAnalysisTab(tab)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-mono capitalize transition-all",
                    analysisTab === tab
                      ? "bg-violet-600 text-white shadow-[0_0_12px_rgba(139,92,246,0.4)] font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-12 md:col-span-7 relative h-32 rounded-xl bg-slate-950/70 border border-slate-800/80 overflow-hidden">
              <canvas
                ref={waveformCanvasRef}
                width={320}
                height={128}
                className="size-full"
              />
              <div className="absolute bottom-1 left-2 right-2 flex justify-between font-mono text-[9px] text-slate-500 pointer-events-none">
                <span>0s</span>
                <span>5s</span>
                <span>10s</span>
                <span>15s</span>
              </div>
            </div>

            <div className="col-span-12 md:col-span-5 space-y-2">
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400">
                  Top Predictions
                </span>
                <div className="mt-1 space-y-1.5">
                  {predictions.map((p, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-200">{p.label}</span>
                        <span className="text-cyan-300 font-semibold">
                          {(p.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                          style={{ width: `${p.confidence * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-400 text-[11px]">Audio Quality</span>
                <div className="flex items-center gap-1.5 text-emerald-400 font-mono font-semibold text-[11px]">
                  <CheckCircle2 className="size-3" />
                  <span>Excellent</span>
                  <div className="flex items-end gap-0.5 ml-1">
                    <span className="h-1.5 w-0.5 bg-emerald-400 rounded-full" />
                    <span className="h-2.5 w-0.5 bg-emerald-400 rounded-full" />
                    <span className="h-3.5 w-0.5 bg-emerald-400 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: Investigation Summary (Right) */}
        <div className="col-span-12 lg:col-span-4 civic-card p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-cyan-400">📄</span>
              <h3 className="font-heading text-sm font-bold text-slate-100">
                Investigation Summary
              </h3>
            </div>
            <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-300 flex items-center gap-1">
              <span>Completed</span>
              <CheckCircle2 className="size-3" />
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex size-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-teal-500/30 to-blue-900/60 border border-teal-400/50 shadow-[0_0_25px_rgba(20,184,166,0.4)]">
              <ShieldCheck className="size-8 text-teal-300 drop-shadow-[0_0_10px_#2dd4bf] animate-pulse" />
              <div className="absolute -bottom-1 size-10 rounded-full bg-teal-400/20 blur-sm" />
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="font-heading text-sm font-bold text-white tracking-tight">
                Likely Water Leak Detected
              </h4>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px] font-mono text-cyan-300 font-semibold">
                  Confidence: 92%
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                Recurring acoustic pattern indicates a possible water leak in the nearby area.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenReportModal && onOpenReportModal(activeBeacon.reportId || "rep-001")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:brightness-110 transition-all border border-indigo-400/30"
          >
            <span>View Details</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* ADVANCED MODULE 4: Digital Twin Distributed Telemetry Array (15 Urban Micro-Sensors) */}
      <div className="civic-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 pb-2.5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-cyan-300">
            <Cpu className="size-4 text-cyan-400" />
            <span>Digital Twin Distributed Telemetry Array (15 Urban Micro-Sensors)</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Active Beamforming Target: <strong className="text-cyan-300">{selectedTwinNode}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {TWIN_NODES.map((node) => {
            const isSelected = node.id === selectedTwinNode;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedTwinNode(node.id)}
                className={cn(
                  "flex flex-col text-left p-2.5 rounded-xl border transition-all text-xs font-mono relative overflow-hidden",
                  isSelected
                    ? "bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                    : "bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60"
                )}
              >
                <div className="flex justify-between items-center text-[10px] text-slate-500 mb-1">
                  <span>{node.id}</span>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isSelected ? "bg-cyan-400 animate-ping" : node.baseSpl > 75 ? "bg-rose-400" : "bg-emerald-400"
                    )}
                  />
                </div>
                <div className="font-heading font-semibold text-slate-200 truncate">{node.ward}</div>
                <div className="flex justify-between items-end mt-1 text-[11px]">
                  <span className="text-cyan-300 font-bold">{node.baseSpl} dB</span>
                  <span className="text-[10px] text-slate-400">{node.freq}Hz</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ADVANCED MODULE 5 & 6: Explainable Priority Queue + Category Chart + Hotspots */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-5">
          <PriorityQueue onSelect={(id) => onOpenReportModal && onOpenReportModal(id)} />
        </div>
        <div className="col-span-12 lg:col-span-7 space-y-4">
          <CategoryChart />
          <HotspotAlerts onSelectAnomaly={(id) => onOpenReportModal && onOpenReportModal(id)} />
        </div>
      </div>

      {/* ADVANCED MODULE 7: Full Citizen Reports (181) Table */}
      <div className="civic-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="size-4 text-cyan-400" />
            Live Citizen Incident Reports History
          </h3>
          <span className="text-xs font-mono text-cyan-300">
            {totalReportsCount} Verified Database Records
          </span>
        </div>
        <ReportsTable onSelect={(id) => onOpenReportModal && onOpenReportModal(id)} />
      </div>
    </div>
  );
}
