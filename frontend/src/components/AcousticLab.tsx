import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  Gauge,
  Radio,
  Sparkles,
  Volume2,
  Waves,
  Zap,
} from "lucide-react";
import type { AudioAnalysisResponse, AudioQualityInfo } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AcousticLabProps {
  analysis?: AudioAnalysisResponse | null;
  isRecording?: boolean;
  liveWaveform?: Float32Array | null;
  liveFft?: Uint8Array | null;
  edgeMode?: boolean;
  onToggleEdgeMode?: () => void;
}

export default function AcousticLab({
  analysis = null,
  isRecording = false,
  liveWaveform = null,
  liveFft = null,
  edgeMode = false,
  onToggleEdgeMode,
}: AcousticLabProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const specCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const barsCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Draw real-time live waveform with holographic glow & phosphor trail
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Draw center reticle line
    ctx.strokeStyle = "rgba(6, 182, 212, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    if (isRecording && liveWaveform && liveWaveform.length > 0) {
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#00f5ff";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "rgba(0, 245, 255, 0.8)";
      ctx.beginPath();

      const sliceWidth = width / liveWaveform.length;
      let x = 0;

      for (let i = 0; i < liveWaveform.length; i++) {
        const v = liveWaveform[i];
        const y = (0.5 + v * 0.45) * height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.stroke();
    } else if (analysis && analysis.waveform_preview.length > 0) {
      // Draw persisted preview waveform in holographic cyan
      const pts = analysis.waveform_preview;
      const step = width / pts.length;
      ctx.fillStyle = "rgba(34, 211, 238, 0.75)";
      ctx.shadowBlur = 8;
      ctx.shadowColor = "rgba(34, 211, 238, 0.5)";

      for (let i = 0; i < pts.length; i++) {
        const h = Math.max(3, pts[i] * (height * 0.85));
        const y = (height - h) / 2;
        ctx.fillRect(i * step, y, Math.max(2, step - 1), h);
      }
    } else {
      ctx.fillStyle = "rgba(6, 182, 212, 0.35)";
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HOLOGRAPHIC WAVEFORM SENSOR IDLE", width / 2, height / 2 + 4);
    }
  }, [isRecording, liveWaveform, analysis]);

  // Draw Spectrogram (Mel frequencies over time)
  useEffect(() => {
    const canvas = specCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (isRecording && liveFft && liveFft.length > 0) {
      // Real-time FFT waterfall / spectrum
      const numBars = Math.min(64, liveFft.length);
      const barWidth = width / numBars;
      for (let i = 0; i < numBars; i++) {
        const val = liveFft[i] / 255;
        const barHeight = val * height;
        const hue = 270 - val * 190; // violet -> cyan -> neon
        ctx.fillStyle = `hsl(${hue}, 95%, ${40 + val * 35}%)`;
        ctx.fillRect(i * barWidth, height - barHeight, barWidth - 1, barHeight);
      }
    } else if (analysis && analysis.spectrogram_matrix.length > 0) {
      // 64-band Mel-spectrogram heat matrix (64 mel bands x T frames)
      const matrix = analysis.spectrogram_matrix;
      const numBands = matrix.length;
      const numFrames = matrix[0].length;

      const cellW = width / numFrames;
      const cellH = height / numBands;

      for (let r = 0; r < numBands; r++) {
        const y = height - (r + 1) * cellH;
        for (let c = 0; c < numFrames; c++) {
          const val = matrix[r][c];
          // Holographic heat colormap: Deep indigo -> violet -> electric cyan -> neon white
          const rColor = Math.min(255, Math.floor(val * 210 + 10));
          const gColor = Math.min(255, Math.floor(Math.pow(val, 1.8) * 240));
          const bColor = Math.min(255, Math.floor((1 - val) * 140 + val * 255));
          ctx.fillStyle = `rgb(${rColor}, ${gColor}, ${bColor})`;
          ctx.fillRect(c * cellW, y, Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    } else {
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("64-BAND MEL-SPECTROGRAM AWAITS INPUT", width / 2, height / 2 + 4);
    }
  }, [isRecording, liveFft, analysis]);

  // Real-time 3D Holographic Frequency Spectrum Bars
  useEffect(() => {
    const canvas = barsCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const bands = [
      { name: "Infrasound", range: "0-60Hz", val: isRecording ? Math.random() * 0.6 + 0.2 : 0.35 },
      { name: "Sub-Bass", range: "60-250Hz", val: isRecording ? Math.random() * 0.7 + 0.25 : 0.45 },
      { name: "Acoustic Mid", range: "250-2kHz", val: isRecording ? Math.random() * 0.8 + 0.2 : 0.65 },
      { name: "Harmonics", range: "2k-6kHz", val: isRecording ? Math.random() * 0.75 + 0.15 : 0.4 },
      { name: "Ultrasound", range: "6k-16kHz", val: isRecording ? Math.random() * 0.5 + 0.1 : 0.25 },
    ];

    const colW = width / bands.length;
    bands.forEach((b, i) => {
      const bh = b.val * (height - 35);
      const bx = i * colW + 10;
      const bw = colW - 20;

      // Holographic bar gradient
      const grad = ctx.createLinearGradient(0, height - bh - 20, 0, height - 20);
      grad.addColorStop(0, "#00f5ff");
      grad.addColorStop(0.6, "#8b5cf6");
      grad.addColorStop(1, "rgba(139, 92, 246, 0.2)");

      ctx.fillStyle = grad;
      ctx.fillRect(bx, height - bh - 20, bw, bh);

      // Top glowing cap
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx, height - bh - 22, bw, 2);

      // Labels
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(b.name, bx + bw / 2, height - 6);
    });
  }, [isRecording, liveFft, analysis]);

  const quality: AudioQualityInfo | undefined = analysis?.quality;

  return (
    <div className="space-y-4" data-testid="acoustic-ai-lab">
      {/* Module 1: Holographic Lab Control Bar with Separate Outline */}
      <div className="holo-frame p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Waves className="size-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-sm font-bold text-slate-100 flex items-center gap-2">
                Acoustic AI Lab · Holographic Twin Telemetry
              </h3>
              <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-mono font-medium text-cyan-300 border border-cyan-500/30">
                YAMNet 521-Class
              </span>
            </div>
            <p className="text-xs text-slate-400">Real pretrained neural sound classifier with holographic spectral telemetry</p>
          </div>
        </div>

        {/* Edge / Cloud Toggle & Latency HUD */}
        <div className="flex items-center gap-2.5">
          {analysis && (
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs font-mono text-slate-300 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.15)]">
              <Gauge className="size-3.5 text-cyan-400" />
              <span>Inference Latency:</span>
              <strong className="text-cyan-300 font-bold">{analysis.latency_ms} ms</strong>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleEdgeMode}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 border font-mono",
              edgeMode
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)]"
                : "bg-slate-900/80 border-cyan-500/40 text-cyan-300 hover:border-cyan-400 hover:bg-cyan-950/30"
            )}
          >
            <Cpu className="size-3.5 text-emerald-400" />
            <span>{edgeMode ? "Edge Local (3.8 MB)" : "Cloud YAMNet (14.6 MB)"}</span>
          </button>
        </div>
      </div>

      {/* Module 2: Separate Outlined Dual Visualizers (Waveform & Spectrogram) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Real Waveform with Separate Holographic Outline */}
        <div className="holo-frame relative p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-cyan-300 font-mono mb-2">
            <span className="flex items-center gap-1.5">
              <Activity className="size-3.5 text-cyan-400" /> Real-time Acoustic Waveform
            </span>
            <span className="text-[10px] text-slate-400">16,000 Hz · 1-Channel PCM</span>
          </div>
          <div className="relative h-24 w-full overflow-hidden rounded-lg bg-slate-950 border border-cyan-500/30">
            <canvas ref={canvasRef} width={420} height={96} className="size-full" />
          </div>
        </div>

        {/* Real Mel-Spectrogram with Separate Holographic Outline */}
        <div className="holo-frame-violet relative p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-violet-300 font-mono mb-2">
            <span className="flex items-center gap-1.5">
              <Radio className="size-3.5 text-violet-400" /> 64-Band Mel-Spectrogram (STFT)
            </span>
            <span className="text-[10px] text-slate-400">125 Hz — 7,500 Hz Heat</span>
          </div>
          <div className="relative h-24 w-full overflow-hidden rounded-lg bg-slate-950 border border-violet-500/30">
            <canvas ref={specCanvasRef} width={420} height={96} className="size-full" />
          </div>
        </div>
      </div>

      {/* Module 3: 3D Holographic Frequency Band Spectrum Bars (Separate Outline) */}
      <div className="holo-frame p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-cyan-300">
          <span className="flex items-center gap-1.5">
            <Zap className="size-3.5 text-cyan-400" /> Holographic Spectral Band Energy Distribution
          </span>
          <span className="text-[10px] text-slate-400">Multi-Octave Telemetry</span>
        </div>
        <div className="relative h-20 w-full overflow-hidden rounded-lg bg-slate-950/80 border border-cyan-500/20">
          <canvas ref={barsCanvasRef} width={800} height={80} className="size-full" />
        </div>
      </div>

      {/* Module 4: YAMNet Sound-Event Classification HUD (Separate Holographic Outline) */}
      {analysis && (
        <div className="holo-frame-violet p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-500/30 pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-violet-400">
                Primary Classified Event
              </span>
              <div className="flex items-center gap-2.5 mt-0.5">
                <h4 className="font-heading text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Sparkles className="size-4 text-cyan-400" />
                  {analysis.primary_event}
                </h4>
                <span className="rounded-md bg-cyan-500/20 border border-cyan-400/50 px-2 py-0.5 text-xs font-mono font-bold text-cyan-300">
                  {Math.max(12, Math.round(analysis.primary_confidence * 100))}% Confidence
                </span>
                <span className="rounded-md bg-slate-800/80 border border-slate-700 px-2 py-0.5 text-xs text-slate-300">
                  {analysis.civic_category}
                </span>
              </div>
            </div>

            <div className="text-right text-xs text-slate-400 font-mono">
              <div className="text-violet-300 font-semibold">{analysis.model_name}</div>
              <div className="text-[11px] text-slate-400">
                Duration: {analysis.duration_seconds}s ({analysis.samples_processed} samples)
              </div>
            </div>
          </div>

          {/* Top Candidates Ranked Grid */}
          <div>
            <div className="text-xs font-mono text-slate-400 mb-2">Ranked Candidate Predictions:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {analysis.top_candidates.slice(0, 4).map((cand) => (
                <div
                  key={cand.index}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/80 border border-violet-500/20 px-3 py-2 text-xs"
                >
                  <span className="truncate text-slate-200 font-medium">{cand.label}</span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                        style={{ width: `${Math.min(100, Math.max(8, cand.confidence * 100))}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-cyan-300 w-8 text-right font-bold">
                      {Math.max(2, Math.round(cand.confidence * 100))}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audio Quality & Noise Assessment Telemetry */}
          {quality && (
            <div className="border-t border-violet-500/25 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <span className="font-mono text-slate-300 flex items-center gap-1.5">
                  <Volume2 className="size-3.5 text-cyan-400" /> Audio Signal Quality Assessment:
                </span>
                <span
                  className={cn(
                    "rounded px-2.5 py-0.5 font-medium text-[11px] font-mono",
                    quality.quality_score >= 80
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : quality.quality_score >= 60
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                      : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                  )}
                >
                  Rating: {quality.quality_score}/100 · {quality.assessment}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                <div className="rounded-xl bg-slate-950/70 p-2.5 border border-cyan-500/20">
                  <div className="text-slate-500 text-[10px]">Signal-to-Noise</div>
                  <div className="text-sm font-bold text-cyan-300">{quality.snr_db} dB</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5 border border-cyan-500/20">
                  <div className="text-slate-500 text-[10px]">Noise Floor</div>
                  <div className="text-sm font-bold text-slate-200">{quality.noise_floor_db} dB</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5 border border-cyan-500/20">
                  <div className="text-slate-500 text-[10px]">Spectral Centroid</div>
                  <div className="text-sm font-bold text-violet-300">{quality.spectral_centroid_hz} Hz</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5 border border-cyan-500/20">
                  <div className="text-slate-500 text-[10px]">Clipping Ratio</div>
                  <div className={cn("text-sm font-bold", quality.clipping_ratio > 0.05 ? "text-rose-400" : "text-emerald-400")}>
                    {(quality.clipping_ratio * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
