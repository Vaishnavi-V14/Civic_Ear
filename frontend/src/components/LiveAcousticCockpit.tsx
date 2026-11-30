import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  FileAudio,
  FolderOpen,
  Mic,
  Network,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Upload,
  Volume2,
  Waves,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  onSelectReport?: (id: string) => void;
}

export default function LiveAcousticCockpit({ onSelectReport }: Props) {
  // Acoustic Lab state
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(12);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeSource, setActiveSource] = useState<"mic" | "upload" | "sample">("mic");

  // Translation toggle state
  const [translateEnabled, setTranslateEnabled] = useState(true);

  // Investigation quick response
  const [investigationAnswer, setInvestigationAnswer] = useState<string | null>(null);

  // Evidence Fusion state
  const [fusionDecision, setFusionDecision] = useState<"accepted" | "rejected" | null>(null);

  // Audio Spectrogram Canvas ref
  const spectrogramCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let t: ReturnType<typeof setInterval> | null = null;
    if (isRecording) {
      t = setInterval(() => setRecordElapsed((s) => s + 1), 1000);
    }
    return () => {
      if (t) clearInterval(t);
    };
  }, [isRecording]);

  // Animated Spectrogram Heatmap
  useEffect(() => {
    const canvas = spectrogramCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let frame = 0;

    const render = () => {
      frame += 0.05;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Generate dynamic spectrogram columns
      const cols = 28;
      const rows = 18;
      const colW = w / cols;
      const rowH = h / rows;

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const freqIntensity = Math.sin(c * 0.4 + frame) * 0.5 + Math.cos(r * 0.3 - frame) * 0.5;
          // Water leak resonance peaks around 1-3 kHz (lower-mid rows)
          const isPeakBand = r >= 8 && r <= 14;
          const heat = Math.max(0, Math.min(1, freqIntensity * (isPeakBand ? 1.4 : 0.6)));

          let color = "#081024";
          if (heat > 0.8) color = "#ef4444"; // Red hot peak
          else if (heat > 0.6) color = "#f59e0b"; // Orange/Yellow
          else if (heat > 0.4) color = "#10b981"; // Green
          else if (heat > 0.2) color = "#06b6d4"; // Cyan
          else color = "#1e1b4b"; // Deep violet

          ctx.fillStyle = color;
          ctx.fillRect(c * colW, h - (r + 1) * rowH, colW - 1, rowH - 1);
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [isRecording]);

  const handleStartRecord = () => {
    setIsRecording(true);
    setRecordElapsed(0);
    toast.info("Microphone listening... analyzing real-time acoustic telemetry.");
  };

  const handleStopRecord = () => {
    setIsRecording(false);
    toast.success("Acoustic analysis complete: 78.4% Water Flow event detected.");
  };

  const mm = String(Math.floor(recordElapsed / 60)).padStart(2, "0");
  const ss = String(recordElapsed % 60).padStart(2, "0");

  return (
    <div className="space-y-4" data-testid="live-acoustic-cockpit">
      {/* 1. TOP KPI METRICS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Reports */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0c1429]/90 p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-violet-950/70 border border-violet-800/50 flex items-center justify-center text-violet-400">
              <Waves className="size-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                Total Reports
              </span>
              <div className="font-heading text-2xl font-bold text-white mt-0.5">142</div>
            </div>
          </div>
          <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-0.5">
            ↑ +12%
          </span>
        </div>

        {/* Resolved */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0c1429]/90 p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-cyan-950/70 border border-cyan-800/50 flex items-center justify-center text-cyan-400">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                Resolved
              </span>
              <div className="font-heading text-2xl font-bold text-white mt-0.5">87</div>
            </div>
          </div>
          <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-0.5">
            ↑ +8%
          </span>
        </div>

        {/* Active Issues */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0c1429]/90 p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-emerald-950/70 border border-emerald-800/50 flex items-center justify-center text-emerald-400">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                Active Issues
              </span>
              <div className="font-heading text-2xl font-bold text-white mt-0.5">55</div>
            </div>
          </div>
          <span className="text-xs font-mono text-amber-400 font-semibold flex items-center gap-0.5">
            ↑ +4%
          </span>
        </div>

        {/* Avg Response */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0c1429]/90 p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-amber-950/70 border border-amber-800/50 flex items-center justify-center text-amber-400">
              <Clock className="size-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                Avg Response
              </span>
              <div className="font-heading text-2xl font-bold text-white mt-0.5">2.8 min</div>
            </div>
          </div>
          <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-0.5">
            ↓ -15%
          </span>
        </div>
      </div>

      {/* 2. MIDDLE ROW: ACOUSTIC LAB + ANALYSIS RESULTS + AI INVESTIGATION AGENT */}
      <div className="grid grid-cols-12 gap-4">
        {/* TOP LEFT: Acoustic Intelligence Lab */}
        <div className="col-span-12 lg:col-span-4 rounded-2xl border border-slate-800/80 bg-[#091122]/95 p-5 flex flex-col justify-between shadow-lg relative overflow-hidden backdrop-blur-xl">
          <div>
            <h3 className="font-heading text-base font-bold text-white">
              Acoustic Intelligence Lab
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Upload or record environmental audio for real-time analysis
            </p>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 mt-3.5">
              <button
                type="button"
                onClick={handleStartRecord}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white py-2 text-xs font-semibold shadow-md cursor-pointer transition-all"
              >
                <Mic className="size-3.5" />
                <span>Record Audio</span>
              </button>
              <button
                type="button"
                onClick={() => toast.info("Select audio file: .wav, .mp3, .m4a supported")}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-300 px-3 py-2 text-xs font-mono transition-colors cursor-pointer"
              >
                <Upload className="size-3.5" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlayingAudio(!isPlayingAudio);
                  toast.success(isPlayingAudio ? "Audio playback paused" : "Playing environmental recording...");
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-300 px-3 py-2 text-xs font-mono transition-colors cursor-pointer"
              >
                <Play className="size-3.5 fill-current" />
                <span>Play Audio</span>
              </button>
            </div>
          </div>

          {/* Symmetrical Waveform & Central Glowing Mic */}
          <div className="relative flex items-center justify-center my-6 w-full">
            <div className="flex items-center gap-1 justify-end flex-1 pr-3">
              {[14, 28, 42, 60, 35, 52, 70, 44, 25, 16].map((h, i) => (
                <span
                  key={`l-${i}`}
                  className="w-1 rounded-full bg-cyan-400/80 transition-all duration-150"
                  style={{
                    height: isRecording ? `${Math.max(6, h * 0.7)}px` : "6px",
                    opacity: 0.3 + (i / 10) * 0.7,
                  }}
                />
              ))}
            </div>

            <div className="relative">
              {isRecording && (
                <div className="absolute -inset-2.5 rounded-full bg-cyan-500/30 blur-md animate-pulse" />
              )}
              <div className="size-20 sm:size-24 rounded-full border-2 border-cyan-400/80 bg-gradient-to-tr from-cyan-950 via-[#0d1c3a] to-indigo-950 flex items-center justify-center shadow-[0_0_35px_rgba(6,182,212,0.4)]">
                <Mic className={cn("size-8 text-cyan-300", isRecording && "animate-pulse")} />
              </div>
            </div>

            <div className="flex items-center gap-1 justify-start flex-1 pl-3">
              {[16, 25, 44, 70, 52, 35, 60, 42, 28, 14].map((h, i) => (
                <span
                  key={`r-${i}`}
                  className="w-1 rounded-full bg-cyan-400/80 transition-all duration-150"
                  style={{
                    height: isRecording ? `${Math.max(6, h * 0.7)}px` : "6px",
                    opacity: 1 - (i / 10) * 0.7,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="text-center space-y-2">
            <div className="font-mono text-xs font-semibold text-slate-300">
              Recording... {mm}:{ss}
            </div>
            <button
              type="button"
              onClick={isRecording ? handleStopRecord : handleStartRecord}
              className="rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 hover:brightness-110 text-white px-5 py-2 text-xs font-semibold shadow-md transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              {isRecording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-3.5" />}
              <span>{isRecording ? "Stop Recording" : "Start Live Mic"}</span>
            </button>
          </div>
        </div>

        {/* TOP CENTER: Analysis Results (Model: YAMNet) */}
        <div className="col-span-12 lg:col-span-5 rounded-2xl border border-slate-800/80 bg-[#091122]/95 p-5 flex flex-col justify-between shadow-lg backdrop-blur-xl">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <h3 className="font-heading text-base font-bold text-white">Analysis Results</h3>
              <span className="rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 font-mono text-[11px] px-2.5 py-0.5 font-bold">
                Model: YAMNet
              </span>
            </div>

            {/* Spectrogram Heatmap & Frequency Bars */}
            <div className="grid grid-cols-12 gap-3 items-center">
              {/* Spectrogram Canvas */}
              <div className="col-span-6 rounded-xl border border-slate-800 bg-[#050914] p-2 relative overflow-hidden">
                <canvas ref={spectrogramCanvasRef} width={180} height={120} className="w-full h-28 block rounded" />
                <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                  <span>0</span>
                  <span>Time (s) 4</span>
                </div>
              </div>

              {/* Classification Bars */}
              <div className="col-span-6 space-y-2 text-xs font-mono">
                <div>
                  <div className="flex justify-between text-slate-200">
                    <span className="font-semibold">Water Flow</span>
                    <span className="text-cyan-300 font-bold">78.4%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full" style={{ width: "78.4%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300">
                    <span>Traffic</span>
                    <span>12.1%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div className="h-full bg-cyan-500 rounded-full" style={{ width: "12.1%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-400">
                    <span>Construction</span>
                    <span>5.2%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div className="h-full bg-violet-400 rounded-full" style={{ width: "5.2%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-400">
                    <span>Machinery</span>
                    <span>2.1%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div className="h-full bg-amber-400 rounded-full" style={{ width: "2.1%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-500">
                    <span>Other</span>
                    <span>1.2%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div className="h-full bg-slate-600 rounded-full" style={{ width: "1.2%" }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[10px] font-mono text-slate-500 flex justify-between">
              <span>Inference Time: 124 ms</span>
              <span>Audio: 4.0s, 16kHz</span>
            </div>
          </div>

          {/* Interpretation Banner */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-2.5 flex items-center gap-2 text-xs text-amber-200 mt-2">
            <span className="text-amber-400">💡</span>
            <span><strong>Interpretation:</strong> Possible water leakage sound. Please verify on-site.</span>
          </div>
        </div>

        {/* TOP RIGHT: AI Investigation Agent */}
        <div className="col-span-12 lg:col-span-3 rounded-2xl border border-slate-800/80 bg-[#091122]/95 p-5 flex flex-col justify-between shadow-lg backdrop-blur-xl">
          <div className="space-y-3">
            <h3 className="font-heading text-base font-bold text-white">AI Investigation Agent</h3>

            {/* 3D Robot Avatar & Speech Bubble */}
            <div className="flex items-start gap-2.5">
              <div className="size-12 rounded-2xl bg-gradient-to-tr from-cyan-400 via-indigo-500 to-violet-600 p-0.5 shadow-[0_0_15px_rgba(6,182,212,0.4)] flex-shrink-0">
                <div className="size-full rounded-2xl bg-[#081024] flex items-center justify-center text-cyan-300">
                  <Brain className="size-6 text-cyan-300 animate-pulse" />
                </div>
              </div>

              <div className="rounded-2xl rounded-tl-none bg-[#101b38] border border-indigo-500/30 p-3 text-xs text-slate-200 leading-relaxed shadow-sm">
                Could you please confirm: Is the sound continuous or intermittent?
              </div>
            </div>
          </div>

          {/* Option Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-4">
            <button
              type="button"
              onClick={() => {
                setInvestigationAnswer("Continuous");
                toast.success("Response recorded: Continuous hydraulic noise.");
              }}
              className={cn(
                "flex-1 py-1.5 px-2 rounded-xl border text-xs font-mono font-medium transition-colors cursor-pointer text-center",
                investigationAnswer === "Continuous"
                  ? "bg-cyan-500/30 border-cyan-400 text-cyan-200"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600"
              )}
            >
              Continuous
            </button>
            <button
              type="button"
              onClick={() => {
                setInvestigationAnswer("Intermittent");
                toast.success("Response recorded: Intermittent pressure pulse.");
              }}
              className={cn(
                "flex-1 py-1.5 px-2 rounded-xl border text-xs font-mono font-medium transition-colors cursor-pointer text-center",
                investigationAnswer === "Intermittent"
                  ? "bg-cyan-500/30 border-cyan-400 text-cyan-200"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600"
              )}
            >
              Intermittent
            </button>
            <button
              type="button"
              onClick={() => setInvestigationAnswer(null)}
              className="py-1.5 px-3 rounded-xl border border-slate-800 bg-slate-900/60 text-slate-500 hover:text-slate-300 text-xs font-mono transition-colors cursor-pointer"
            >
              Skip
            </button>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM ROW: MULTILINGUAL VOICE RECOGNITION + EVIDENCE FUSION */}
      <div className="grid grid-cols-12 gap-4">
        {/* BOTTOM LEFT: Multilingual Voice Recognition */}
        <div className="col-span-12 lg:col-span-6 rounded-2xl border border-slate-800/80 bg-[#091122]/95 p-5 space-y-3.5 shadow-lg backdrop-blur-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <h3 className="font-heading text-base font-bold text-white">
                Multilingual Voice Recognition
              </h3>
              <span className="rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 font-mono text-[11px] px-2.5 py-0.5 font-bold flex items-center gap-1">
                <Check className="size-3" />
                <span>Language Detected: Kannada (kn)</span>
              </span>
            </div>

            {/* Original Spoken Text Box */}
            <div className="rounded-xl border border-slate-800 bg-[#060a16] p-3 text-sm text-slate-100 font-medium leading-relaxed">
              ನಮ್ಮ ಗಲಿಯಲ್ಲಿ ನೀರು ಸೋರಿಕೆ ಆಗುತ್ತದೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ.
            </div>

            {/* Translation Toggle & Text Box */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                  <span className="text-cyan-400">文A</span> Translate to English
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={translateEnabled}
                    onChange={(e) => setTranslateEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>

              {translateEnabled && (
                <div className="rounded-xl border border-slate-800 bg-[#060a16] p-3 text-sm text-slate-300 leading-relaxed font-sans">
                  There is a water leakage in our lane. Please check it.
                </div>
              )}
            </div>
          </div>

          {/* Audio Playback Bar */}
          <div className="rounded-xl border border-slate-800 bg-[#060a16] p-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlayingAudio(!isPlayingAudio)}
              className="size-8 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/50 text-indigo-300 flex items-center justify-center cursor-pointer transition-colors"
            >
              {isPlayingAudio ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
            </button>
            <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-cyan-400 rounded-full" style={{ width: isPlayingAudio ? "65%" : "30%" }} />
            </div>
            <span className="text-[10px] font-mono text-slate-400">0:00 / 0:05</span>
          </div>
        </div>

        {/* BOTTOM RIGHT: Evidence Fusion & Connections */}
        <div className="col-span-12 lg:col-span-6 rounded-2xl border border-slate-800/80 bg-[#091122]/95 p-5 shadow-lg backdrop-blur-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <h3 className="font-heading text-base font-bold text-white">
                Evidence Fusion & Connections
              </h3>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-slate-400">Connection Score</span>
                <span className="text-emerald-400 font-bold text-sm bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded">
                  92%
                </span>
              </div>
            </div>

            {/* Interactive Star Graph & Details */}
            <div className="grid grid-cols-12 gap-3 items-center">
              {/* Star Node Diagram */}
              <div className="col-span-6 relative h-40 rounded-xl border border-slate-800 bg-[#050914] overflow-hidden flex items-center justify-center">
                {/* Central Audio Hub */}
                <div className="size-14 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 border-2 border-violet-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(139,92,246,0.6)] z-10">
                  <Waves className="size-6 text-white animate-pulse" />
                </div>

                {/* Satellite Nodes */}
                <div className="absolute top-3 left-4 size-7 rounded-lg bg-indigo-950 border border-indigo-400 flex items-center justify-center text-indigo-300 text-[10px] font-mono">
                  🔊
                </div>
                <div className="absolute top-3 right-4 size-7 rounded-lg bg-cyan-950 border border-cyan-400 flex items-center justify-center text-cyan-300 text-[10px] font-mono">
                  📍
                </div>
                <div className="absolute bottom-3 left-4 size-7 rounded-lg bg-amber-950 border border-amber-400 flex items-center justify-center text-amber-300 text-[10px] font-mono">
                  ⏱️
                </div>
                <div className="absolute bottom-3 right-4 size-7 rounded-lg bg-emerald-950 border border-emerald-400 flex items-center justify-center text-emerald-300 text-[10px] font-mono">
                  📄
                </div>

                {/* Connecting Rays */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <line x1="50%" y1="50%" x2="20%" y2="20%" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="3 3" />
                  <line x1="50%" y1="50%" x2="80%" y2="20%" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="3 3" />
                  <line x1="50%" y1="50%" x2="20%" y2="80%" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 3" />
                  <line x1="50%" y1="50%" x2="80%" y2="80%" stroke="#34d399" strokeWidth="1.5" strokeDasharray="3 3" />
                </svg>
              </div>

              {/* Corroboration Breakdown */}
              <div className="col-span-6 space-y-2 text-xs font-mono">
                <span className="text-[10px] uppercase text-slate-500 tracking-wider block">
                  REASON:
                </span>
                <ul className="space-y-1 text-slate-300 text-xs">
                  <li className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-violet-400" /> Similar audio pattern
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-cyan-400" /> Nearby location (380m)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-amber-400" /> 2 reports in last hour
                  </li>
                </ul>

                <div className="pt-1">
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full" style={{ width: "92%" }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Decision Buttons */}
          <div className="flex items-center gap-2 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setFusionDecision("accepted");
                toast.success("Corroboration link verified & accepted.");
              }}
              className={cn(
                "flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                fusionDecision === "accepted"
                  ? "bg-emerald-600 border-emerald-400 text-white"
                  : "bg-emerald-950/60 border-emerald-500/50 hover:bg-emerald-900/60 text-emerald-300"
              )}
            >
              <Check className="size-3.5" />
              <span>Accept</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFusionDecision("rejected");
                toast.info("Corroboration link dismissed.");
              }}
              className={cn(
                "flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                fusionDecision === "rejected"
                  ? "bg-rose-600 border-rose-400 text-white"
                  : "bg-rose-950/60 border-rose-500/50 hover:bg-rose-900/60 text-rose-300"
              )}
            >
              <X className="size-3.5" />
              <span>Reject</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. FOOTER STATUS BAR MATCHING SCREENSHOT 2 */}
      <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-3 border-t border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
          <span className="text-emerald-300 font-medium">All systems operational</span>
          <span className="text-slate-600">|</span>
          <span>Last updated: 10:24 AM</span>
        </div>
        <div className="flex items-center gap-3 text-slate-500 text-[11px] hidden sm:flex">
          <span>Model: YAMNet + Faster-Whisper</span>
          <span>Sensors: Active</span>
        </div>
      </div>
    </div>
  );
}
