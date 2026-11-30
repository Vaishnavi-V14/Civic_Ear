import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Compass,
  Cpu,
  Eye,
  Layers,
  Maximize2,
  Radio,
  RotateCcw,
  Sparkles,
  Volume2,
  Waves,
  Zap,
} from "lucide-react";
import type { Hotspot, Report } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  reports: Report[];
  hotspots: Hotspot[];
  onSelectReport?: (id: string) => void;
}

// 15 Bengaluru digital twin acoustic sensor nodes
const TWIN_NODES = [
  { id: "NODE-IND-01", ward: "Indiranagar", x: 0.65, y: 0.38, baseSpl: 62.4, freq: 120, type: "Substation Hum" },
  { id: "NODE-KRM-02", ward: "Koramangala", x: 0.58, y: 0.56, baseSpl: 78.8, freq: 1840, type: "Water Rupture" },
  { id: "NODE-SLK-03", ward: "Silk Board", x: 0.56, y: 0.68, baseSpl: 84.1, freq: 88, type: "Traffic Gridlock" },
  { id: "NODE-HSR-04", ward: "HSR Layout", x: 0.68, y: 0.72, baseSpl: 58.6, freq: 440, type: "Ambient Flow" },
  { id: "NODE-WHF-05", ward: "Whitefield", x: 0.88, y: 0.42, baseSpl: 71.3, freq: 2400, type: "Construction Drill" },
  { id: "NODE-MRT-06", ward: "Marathahalli", x: 0.78, y: 0.48, baseSpl: 76.5, freq: 160, type: "Flyover Vibration" },
  { id: "NODE-JYN-07", ward: "Jayanagar", x: 0.44, y: 0.62, baseSpl: 52.0, freq: 520, type: "Park Boundary" },
  { id: "NODE-MLW-08", ward: "Malleshwaram", x: 0.38, y: 0.28, baseSpl: 64.2, freq: 310, type: "Market Hub" },
  { id: "NODE-HBL-09", ward: "Hebbal", x: 0.50, y: 0.18, baseSpl: 79.4, freq: 140, type: "Expressway Pulse" },
  { id: "NODE-YLH-10", ward: "Yelahanka", x: 0.52, y: 0.08, baseSpl: 48.7, freq: 650, type: "Suburban Basin" },
  { id: "NODE-ELC-11", ward: "Electronic City", x: 0.72, y: 0.88, baseSpl: 66.9, freq: 120, type: "Power Substation" },
  { id: "NODE-RJJ-12", ward: "Rajajinagar", x: 0.34, y: 0.32, baseSpl: 68.3, freq: 2800, type: "Industrial Spark" },
  { id: "NODE-BSV-13", ward: "Basavanagudi", x: 0.40, y: 0.54, baseSpl: 55.1, freq: 440, type: "Heritage Square" },
  { id: "NODE-MGR-14", ward: "MG Road", x: 0.52, y: 0.40, baseSpl: 74.6, freq: 980, type: "Metro Transit" },
  { id: "NODE-BSK-15", ward: "Banashankari", x: 0.32, y: 0.64, baseSpl: 59.2, freq: 350, type: "Transit Interchange" },
];

export default function HolographicDigitalTwin({ reports, hotspots, onSelectReport }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedNode, setSelectedNode] = useState<string>("NODE-KRM-02");
  const [showWavefronts, setShowWavefronts] = useState(true);
  const [showRadar, setShowRadar] = useState(true);
  const [showMesh, setShowMesh] = useState(true);
  const [showHeat, setShowHeat] = useState(true);
  const [radarAngle, setRadarAngle] = useState(0);

  // Active node data
  const activeNode = TWIN_NODES.find((n) => n.id === selectedNode) || TWIN_NODES[1];
  const nodeReports = reports.filter((r) => r.ward.toLowerCase() === activeNode.ward.toLowerCase());

  // Animation Loop for Holographic 3D Digital Twin Canvas
  useEffect(() => {
    let animId: number;
    let angle = 0;
    let waveRadius = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = () => {
      angle = (angle + 0.02) % (Math.PI * 2);
      waveRadius = (waveRadius + 0.8) % 180;
      setRadarAngle(Math.round((angle * 180) / Math.PI));

      const w = canvas.width;
      const h = canvas.height;

      // Dark obsidian clear
      ctx.fillStyle = "rgba(4, 9, 20, 0.42)";
      ctx.fillRect(0, 0, w, h);

      // 1. Isometric 3D Holographic Perspective Mesh
      if (showMesh) {
        ctx.save();
        ctx.strokeStyle = "rgba(6, 182, 212, 0.12)";
        ctx.lineWidth = 1;

        const gridSize = 40;
        const cols = Math.floor(w / gridSize);
        const rows = Math.floor(h / gridSize);

        for (let i = 0; i <= cols; i++) {
          ctx.beginPath();
          ctx.moveTo(i * gridSize, 0);
          ctx.lineTo(i * gridSize, h);
          ctx.stroke();
        }
        for (let j = 0; j <= rows; j++) {
          ctx.beginPath();
          ctx.moveTo(0, j * gridSize);
          ctx.lineTo(w, j * gridSize);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Holographic Acoustic Wavefront Propagation (Decibel sound rings)
      if (showWavefronts) {
        ctx.save();
        // Propagate waves from active node and high priority hotspots
        const sourceX = activeNode.x * w;
        const sourceY = activeNode.y * h;

        for (let r = 0; r < 4; r++) {
          const currentR = (waveRadius + r * 45) % 180;
          const alpha = Math.max(0, 1 - currentR / 180) * 0.45;
          ctx.beginPath();
          ctx.arc(sourceX, sourceY, currentR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(6, 182, 212, ${alpha})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Shockwave glow
          ctx.beginPath();
          ctx.arc(sourceX, sourceY, currentR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(168, 85, 247, ${alpha * 0.6})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Beamforming Radar Azimuth Scanner
      if (showRadar) {
        ctx.save();
        const cx = activeNode.x * w;
        const cy = activeNode.y * h;
        const radarR = 140;

        // Outer reticle circle
        ctx.beginPath();
        ctx.arc(cx, cy, radarR, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(6, 182, 212, 0.25)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Radar beam sweep arc
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radarR);
        gradient.addColorStop(0, "rgba(6, 182, 212, 0.28)");
        gradient.addColorStop(1, "rgba(6, 182, 212, 0.0)");

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radarR, angle - 0.45, angle);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        // Needle
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * radarR, cy + Math.sin(angle) * radarR);
        ctx.strokeStyle = "rgba(34, 211, 238, 0.85)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Urban Acoustic Node Matrix (Bangalore twin sensors)
      TWIN_NODES.forEach((node) => {
        const nx = node.x * w;
        const ny = node.y * h;
        const isSelected = node.id === selectedNode;

        ctx.save();
        // Base ground circle
        ctx.beginPath();
        ctx.arc(nx, ny, isSelected ? 8 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "#00f5ff" : node.baseSpl > 75 ? "#f43f5e" : "#22d3ee";
        ctx.shadowColor = isSelected ? "#00f5ff" : "#22d3ee";
        ctx.shadowBlur = isSelected ? 16 : 8;
        ctx.fill();

        // 3D Altitude Pin
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx, ny - (isSelected ? 26 : 14));
        ctx.strokeStyle = isSelected ? "rgba(0, 245, 255, 0.9)" : "rgba(34, 211, 238, 0.5)";
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.stroke();

        // Top Telemetry Tag
        ctx.beginPath();
        ctx.arc(nx, ny - (isSelected ? 26 : 14), isSelected ? 5 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "#c084fc" : "#38bdf8";
        ctx.fill();

        // Ward Text Callout
        ctx.font = isSelected ? "bold 11px monospace" : "10px monospace";
        ctx.fillStyle = isSelected ? "#ffffff" : "rgba(148, 163, 184, 0.85)";
        ctx.textAlign = "center";
        ctx.fillText(node.ward, nx, ny + (isSelected ? 20 : 14));

        if (isSelected) {
          ctx.font = "9px monospace";
          ctx.fillStyle = "#22d3ee";
          ctx.fillText(`${node.baseSpl} dB · ${node.freq}Hz`, nx, ny + 31);
        }

        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [showWavefronts, showRadar, showMesh, selectedNode, activeNode]);

  return (
    <div className="space-y-4" data-testid="holographic-digital-twin">
      {/* Top Telemetry Header with Separate Outline */}
      <div className="holo-frame p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Radio className="size-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-base font-bold text-slate-100 flex items-center gap-2">
                Holographic Acoustic Digital Twin
                <span className="rounded-full bg-cyan-500/15 border border-cyan-500/40 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
                  REAL-TIME MESH
                </span>
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              3D urban sound propagation field · 15 active acoustic telemetry nodes · Beamforming angle:{" "}
              <span className="text-cyan-300 font-mono font-semibold">{radarAngle}°</span>
            </p>
          </div>
        </div>

        {/* Layer Controls HUD */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => setShowWavefronts(!showWavefronts)}
            className={cn(
              "rounded-lg px-2.5 py-1 border transition-all",
              showWavefronts
                ? "bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-900/60 border-slate-800 text-slate-400"
            )}
          >
            Wavefronts {showWavefronts ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setShowRadar(!showRadar)}
            className={cn(
              "rounded-lg px-2.5 py-1 border transition-all",
              showRadar
                ? "bg-violet-500/20 border-violet-400/60 text-violet-200 shadow-[0_0_12px_rgba(168,85,247,0.2)]"
                : "bg-slate-900/60 border-slate-800 text-slate-400"
            )}
          >
            Radar Azimuth {showRadar ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setShowMesh(!showMesh)}
            className={cn(
              "rounded-lg px-2.5 py-1 border transition-all",
              showMesh
                ? "bg-teal-500/20 border-teal-400/60 text-teal-200"
                : "bg-slate-900/60 border-slate-800 text-slate-400"
            )}
          >
            Spatial Grid {showMesh ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {/* Main Digital Twin Grid (Separate Outlined Modules) */}
      <div className="grid grid-cols-12 gap-4">
        {/* Module 1: 3D Holographic Spatial Projection Canvas */}
        <div className="col-span-12 lg:col-span-8">
          <div className="holo-frame relative h-[520px] overflow-hidden p-2">
            {/* HUD Corner Reticles */}
            <div className="absolute top-2 left-2 size-4 border-t-2 border-l-2 border-cyan-400/70 pointer-events-none" />
            <div className="absolute top-2 right-2 size-4 border-t-2 border-r-2 border-cyan-400/70 pointer-events-none" />
            <div className="absolute bottom-2 left-2 size-4 border-b-2 border-l-2 border-cyan-400/70 pointer-events-none" />
            <div className="absolute bottom-2 right-2 size-4 border-b-2 border-r-2 border-cyan-400/70 pointer-events-none" />

            {/* Canvas */}
            <canvas
              ref={canvasRef}
              width={780}
              height={500}
              className="size-full cursor-crosshair rounded-xl bg-slate-950/80"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const clickX = (e.clientX - rect.left) / rect.width;
                const clickY = (e.clientY - rect.top) / rect.height;
                // Find nearest node
                let closest = TWIN_NODES[0];
                let minD = Infinity;
                TWIN_NODES.forEach((n) => {
                  const d = (n.x - clickX) ** 2 + (n.y - clickY) ** 2;
                  if (d < minD) {
                    minD = d;
                    closest = n;
                  }
                });
                setSelectedNode(closest.id);
              }}
            />

            {/* Floating Spatial Compass Badge */}
            <div className="absolute top-4 left-4 flex items-center gap-2 rounded-lg bg-slate-900/80 border border-cyan-500/30 px-3 py-1.5 font-mono text-[11px] text-cyan-300 backdrop-blur-md">
              <Compass className="size-3.5 animate-spin" style={{ animationDuration: "12s" }} />
              <span>Grid Center: 12.9716° N, 77.5946° E</span>
            </div>

            {/* Quick Node Selector Pills */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
              {TWIN_NODES.slice(0, 8).map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node.id)}
                  className={cn(
                    "flex-shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-mono transition-all border",
                    node.id === selectedNode
                      ? "bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.3)] font-bold"
                      : "bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200"
                  )}
                >
                  {node.ward} ({node.baseSpl}dB)
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Module 2: Active Digital Twin Node Telemetry & Evidence (Separate Holographic Outline) */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {/* Active Node Telemetry Card */}
          <div className="holo-frame-violet p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-violet-500/30 pb-2.5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-violet-300">Target Twin Node</span>
                <h3 className="font-heading text-lg font-bold text-slate-50 flex items-center gap-2">
                  <Zap className="size-4 text-violet-400" />
                  {activeNode.ward}
                </h3>
              </div>
              <span className="rounded bg-violet-500/20 border border-violet-500/40 px-2 py-0.5 font-mono text-[11px] font-semibold text-violet-300">
                {activeNode.id}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80">
                <div className="text-slate-500 text-[10px]">Acoustic SPL</div>
                <div className="text-base font-bold text-cyan-300">{activeNode.baseSpl} dB</div>
                <div className="text-[10px] text-slate-400">Peak Pressure</div>
              </div>
              <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80">
                <div className="text-slate-500 text-[10px]">Dominant Freq</div>
                <div className="text-base font-bold text-violet-300">{activeNode.freq} Hz</div>
                <div className="text-[10px] text-slate-400">Harmonic Core</div>
              </div>
            </div>

            <div className="rounded-lg bg-slate-950/50 p-2.5 border border-slate-800/80 text-xs space-y-1">
              <div className="flex justify-between text-slate-400 font-mono text-[11px]">
                <span>Acoustic Signature:</span>
                <span className="text-teal-300 font-semibold">{activeNode.type}</span>
              </div>
              <div className="flex justify-between text-slate-400 font-mono text-[11px]">
                <span>Speed of Sound:</span>
                <span className="text-slate-300">343.2 m/s (Dry 26°C)</span>
              </div>
              <div className="flex justify-between text-slate-400 font-mono text-[11px]">
                <span>Spatial Wave Velocity:</span>
                <span className="text-slate-300">0.29 ms/meter</span>
              </div>
            </div>
          </div>

          {/* Incident Corroborations at this Digital Twin Node */}
          <div className="holo-frame-amber p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
              <span className="label-mono flex items-center gap-1 text-amber-300 font-semibold">
                <Activity className="size-3.5" /> Corroborated Sector Reports ({nodeReports.length})
              </span>
              <span className="text-[10px] font-mono text-slate-400">In {activeNode.ward}</span>
            </div>

            {nodeReports.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                No active incidents reported in this digital twin sector.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {nodeReports.slice(0, 3).map((r) => (
                  <div
                    key={r.id}
                    onClick={() => onSelectReport?.(r.id)}
                    className="group cursor-pointer rounded-lg bg-slate-950/70 border border-slate-800/80 p-2 text-xs transition-colors hover:border-amber-500/50"
                  >
                    <div className="flex justify-between items-center text-slate-200 font-medium">
                      <span className="truncate group-hover:text-amber-300 transition-colors">{r.title}</span>
                      <span className="text-amber-400 font-mono text-[11px] font-bold">{r.priority_score} pts</span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-1">
                      <span>{r.category}</span>
                      {r.audio_event && (
                        <>
                          <span>•</span>
                          <span className="text-teal-300 flex items-center gap-1">
                            <Waves className="size-3" /> {r.audio_event}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Module 3: Digital Twin Holographic Sensor Matrix Array (Full Width with Separate Outline) */}
      <div className="holo-frame p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 pb-2.5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-cyan-300">
            <Cpu className="size-4 text-cyan-400" />
            <span>Digital Twin Distributed Telemetry Array (15 Urban Micro-Sensors)</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">Click node to lock radar beamforming</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {TWIN_NODES.map((node) => {
            const isSelected = node.id === selectedNode;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNode(node.id)}
                className={cn(
                  "flex flex-col text-left p-2.5 rounded-xl border transition-all text-xs font-mono relative overflow-hidden",
                  isSelected
                    ? "bg-cyan-500/15 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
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
    </div>
  );
}
