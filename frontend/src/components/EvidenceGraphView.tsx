import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Bell,
  Check,
  Cpu,
  Eye,
  FileText,
  Flag,
  GitFork,
  MapPin,
  Minus,
  Network,
  Plus,
  Radio,
  Share2,
  Waves,
  CloudSun,
  X,
  Zap,
} from "lucide-react";
import { useReports } from "@/lib/civic";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  onSelectReport?: (id: string) => void;
}

interface EvidenceLink {
  id: string;
  sourceWard: string;
  sourceSound: string;
  sourceFreq: string;
  targetWard: string;
  targetSound: string;
  fusionScore: number;
  audioSim: number;
  spatialDistMeters: number;
  spatialSim: number;
  temporalHours: number;
  temporalSim: number;
  textSim: number;
  whyLinked: string;
  incidentA: string;
  incidentB: string;
  status: "verified" | "flagged" | "pending";
}

const EVIDENCE_LINKS: EvidenceLink[] = [
  {
    id: "link-01",
    sourceWard: "Indiranagar",
    sourceSound: "Water Pipe Rupture",
    sourceFreq: "1,840 Hz",
    targetWard: "Koramangala 80ft",
    targetSound: "Water Pipe Rupture",
    fusionScore: 0.94,
    audioSim: 0.96,
    spatialDistMeters: 380,
    spatialSim: 0.94,
    temporalHours: 1.2,
    temporalSim: 0.92,
    textSim: 0.88,
    whyLinked: "Audio vectors match 96% YAMNet Water Rupture signature. Located 380m apart within 1.2 hours along BWSSB pipe corridor.",
    incidentA: "e1ceb1f1-33b1-d0dc-c552-d0a0b66f3507",
    incidentB: "71a6014c-5f3c-44dc-5ef7-07b0f2e6195f",
    status: "pending",
  },
  {
    id: "link-02",
    sourceWard: "Koramangala",
    sourceSound: "Transformer 100Hz Magnetostriction Hum",
    sourceFreq: "100 Hz",
    targetWard: "Indiranagar 100ft",
    targetSound: "Transformer Hum",
    fusionScore: 0.88,
    audioSim: 0.91,
    spatialDistMeters: 420,
    spatialSim: 0.89,
    temporalHours: 2.5,
    temporalSim: 0.85,
    textSim: 0.79,
    whyLinked: "Electrical harmonic frequency matches BESCOM 100 Hz substation grid baseline, recurring across two adjacent transformer poles.",
    incidentA: "0822e8f3-6c03-1199-972a-846916419f82",
    incidentB: "571aa876-6c30-7511-b2b9-437a28df6ec4",
    status: "pending",
  },
  {
    id: "link-03",
    sourceWard: "Koramangala",
    sourceSound: "Structural Impact Infrasound",
    sourceFreq: "88 Hz",
    targetWard: "Silk Board Ramp",
    targetSound: "Flyover Vibration",
    fusionScore: 0.82,
    audioSim: 0.85,
    spatialDistMeters: 180,
    spatialSim: 0.92,
    temporalHours: 1.8,
    temporalSim: 0.88,
    textSim: 0.72,
    whyLinked: "Infrasound thud recurring every 45-90 seconds with flyover expansion joint vibration under heavy bus axle transit.",
    incidentA: "e1ceb1f1-33b1-d0dc-c552-d0a0b66f3507",
    incidentB: "71a6014c-5f3c-44dc-5ef7-07b0f2e6195f",
    status: "pending",
  },
  {
    id: "link-04",
    sourceWard: "Koramangala",
    sourceSound: "Jackhammer Rock Drill",
    sourceFreq: "2,400 Hz",
    targetWard: "Whitefield ITPL",
    targetSound: "Night Construction Drill",
    fusionScore: 0.79,
    audioSim: 0.82,
    spatialDistMeters: 550,
    spatialSim: 0.81,
    temporalHours: 3.2,
    temporalSim: 0.76,
    textSim: 0.74,
    whyLinked: "Acoustic envelope matches hydraulic drill hammer impact pattern across unauthorized late-night trenching site.",
    incidentA: "b6f52a8e-28b9-49dd-9b88-12e02235bb77",
    incidentB: "30ef0528-5ae0-4f93-8fa9-ca4e7fc55a5b",
    status: "pending",
  },
];

// Connected Evidence Star Graph Nodes (Matching Screenshot 2)
interface StarNode {
  id: string;
  label: string;
  type: string;
  icon: string;
  x: number; // percentage
  y: number; // percentage
  description: string;
  detail: string;
  confidence: string;
  confidenceStrength: string;
}

const STAR_NODES: StarNode[] = [
  {
    id: "incident-signal",
    label: "Incident signal",
    type: "signal",
    icon: "🔔",
    x: 50,
    y: 54,
    description: "Central Zone vibration event · confidence 92%",
    detail: "Repeating infrasound thud (88 Hz) aligning with nighttime pipeline pressure surges and bus transit.",
    confidence: "92%",
    confidenceStrength: "Strong",
  },
  {
    id: "sensor-ce18",
    label: "Sensor CE-18",
    type: "sensor",
    icon: "📡",
    x: 50,
    y: 18,
    description: "Acoustic IoT Micro-Sensor 18 · Koramangala 80ft",
    detail: "Peak frequency 88 Hz, baseline SNR 28.4 dB. Acoustic signature cross-verified across 3 telemetry packets.",
    confidence: "96%",
    confidenceStrength: "Strong",
  },
  {
    id: "public-report",
    label: "Public report",
    type: "report",
    icon: "📄",
    x: 26,
    y: 46,
    description: "Spoken Citizen Report · Central Zone",
    detail: "18 citizens corroborated persistent rhythmic structural shaking in residences along 80 Feet Road.",
    confidence: "88%",
    confidenceStrength: "Strong",
  },
  {
    id: "road-works",
    label: "Road works",
    type: "works",
    icon: "📈",
    x: 74,
    y: 46,
    description: "BBMP Ward 151 Trenching Work Authorization",
    detail: "Active municipal water pipe laying and pneumatic rock breaker usage logged between 22:00 and 04:00.",
    confidence: "91%",
    confidenceStrength: "Strong",
  },
  {
    id: "traffic-pattern",
    label: "Traffic pattern",
    type: "traffic",
    icon: "🌊",
    x: 34,
    y: 84,
    description: "BMTC Heavy Bus Route #201 Transit Flow",
    detail: "Multi-axle Volvo buses traversing flyover expansion joints every 60-90 seconds generate synchronized 88 Hz harmonics.",
    confidence: "84%",
    confidenceStrength: "Moderate",
  },
  {
    id: "weather-context",
    label: "Weather context",
    type: "weather",
    icon: "⛅",
    x: 66,
    y: 84,
    description: "Atmospheric Telemetry · 28°C · Wind 6 km/h",
    detail: "Stable acoustic boundary layer; zero precipitation noise interference detected in Koramangala basin.",
    confidence: "95%",
    confidenceStrength: "Optimal",
  },
];

const GRAPH_NODES = [
  { id: "k-80", name: "Koramangala 80ft", x: 140, y: 110, color: "#06b6d4" },
  { id: "k-4", name: "Koramangala 4th", x: 280, y: 80, color: "#06b6d4" },
  { id: "s-ramp", name: "Silk Board Ramp", x: 230, y: 240, color: "#f43f5e" },
  { id: "s-jct", name: "Silk Board Jct", x: 370, y: 260, color: "#f43f5e" },
  { id: "i-100", name: "Indiranagar 100ft", x: 440, y: 120, color: "#a855f7" },
  { id: "i-12", name: "Indiranagar 12th", x: 550, y: 140, color: "#a855f7" },
  { id: "w-itpl", name: "Whitefield ITPL", x: 500, y: 260, color: "#f59e0b" },
];


// Context Graph Circular Clusters data (Matching Screenshot 3)
interface ContextEntityData {
  id: string;
  name: string;
  type: string;
  properties: { label: string; value: string }[];
  relationships: { dir: "->" | "<-"; target: string; rel: string }[];
}

const CONTEXT_ENTITIES_DATA: Record<string, ContextEntityData> = {
  "london-fields": {
    id: "london-fields",
    name: "London Fields",
    type: "NEIGHBORHOOD ENTITY",
    properties: [
      { label: "Zone Basin", value: "Central Zone Koramangala / East" },
      { label: "Coordinates", value: "12.9352, 77.6245" },
      { label: "Acoustic Baseline", value: "48.2 dBFS (88 Hz Infrasound Harmonic)" },
    ],
    relationships: [
      { dir: "->", target: "lively", rel: "has atmosphere" },
      { dir: "->", target: "Hackney", rel: "part of" },
      { dir: "->", target: "London Borough of Hackney", rel: "part of" },
      { dir: "<-", target: "Brat x Climpson's Arch", rel: "located in" },
      { dir: "<-", target: "Broadway Market", rel: "located in" },
      { dir: "<-", target: "Café Cecilia", rel: "located in" },
      { dir: "<-", target: "London Fields Lido", rel: "located in" },
      { dir: "<-", target: "London Fields park", rel: "located in" },
    ],
  },
  "sensor-ce18": {
    id: "sensor-ce18",
    name: "Sensor CE-18 IoT Node",
    type: "VENUE ENTITY",
    properties: [
      { label: "Micro-sensor Type", value: "Tri-axial MEMS Acoustic Hydrophone" },
      { label: "Sensitivity", value: "-28.4 dBFS SNR" },
      { label: "Correlation Match", value: "96% Water Pipe Rupture YAMNet" },
    ],
    relationships: [
      { dir: "->", target: "London Fields", rel: "located in" },
      { dir: "->", target: "Water Pipe Rupture", rel: "detects acoustic pattern" },
      { dir: "<-", target: "Spoken Report #804", rel: "cross-corroborated by" },
    ],
  },
};

export default function EvidenceGraphView({ onSelectReport }: Props) {
  const [graphMode, setGraphMode] = useState<"connected" | "context_graph" | "fusion">("context_graph");
  const [contextFilter, setContextFilter] = useState<string>("All");
  const [contextZoom, setContextZoom] = useState<number>(144);
  const [selectedEntityId, setSelectedEntityId] = useState<string>("london-fields");
  const contextCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedStarNode, setSelectedStarNode] = useState<StarNode>(STAR_NODES[0]);
  const [selectedLink, setSelectedLink] = useState<EvidenceLink>(EVIDENCE_LINKS[2]);
  const [confirmedLinks, setConfirmedLinks] = useState<Record<string, "confirmed" | "flagged">>({});

  const { data: reports = [] } = useReports({});
  const fusionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalReportsCount = reports.length || 183;


  // Animated Circular Cluster Graph (Matching Screenshot 3 TrustGraph)
  useEffect(() => {
    if (graphMode !== "context_graph") return;
    const canvas = contextCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const clusters = [
      { id: "atmosphere", name: "ATMOSPHERE", x: 380, y: 150, r: 68, color: "#2dd4bf", count: 18 },
      { id: "venue", name: "VENUE", x: 250, y: 190, r: 64, color: "#34d399", count: 20 },
      { id: "city", name: "CITY", x: 500, y: 160, r: 52, color: "#818cf8", count: 16 },
      { id: "event", name: "EVENT", x: 540, y: 240, r: 46, color: "#f472b6", count: 14 },
      { id: "neighborhood", name: "NEIGHBORHOOD", x: 510, y: 350, r: 68, color: "#fbbf24", count: 22 },
      { id: "transport", name: "TRANSPORT", x: 230, y: 320, r: 58, color: "#f87171", count: 18 },
    ];

    const render = () => {
      t += 0.02;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Grid lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // 2. Cross-cluster rays (Venue -> Neighborhood -> Atmosphere)
      const rays = [
        { from: clusters[1], to: clusters[4], color: "#34d399" },
        { from: clusters[0], to: clusters[4], color: "#2dd4bf" },
        { from: clusters[2], to: clusters[4], color: "#818cf8" },
        { from: clusters[5], to: clusters[4], color: "#f87171" },
        { from: clusters[1], to: clusters[0], color: "#2dd4bf" },
      ];

      rays.forEach((ray, idx) => {
        ctx.strokeStyle = ray.color;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ray.from.x, ray.from.y);
        ctx.lineTo(ray.to.x, ray.to.y);
        ctx.stroke();

        // Traveling pulse particle
        const pulse = (t * 0.7 + idx * 0.2) % 1;
        const px = ray.from.x + (ray.to.x - ray.from.x) * pulse;
        const py = ray.from.y + (ray.to.y - ray.from.y) * pulse;
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = ray.color;
        ctx.shadowColor = ray.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // 3. Render circular rings with nodes
      clusters.forEach((c) => {
        // Outer ring circle
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.stroke();

        // Label above cluster
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(c.name, c.x, c.y - c.r - 8);

        // Sub-nodes along circumference
        for (let i = 0; i < c.count; i++) {
          const angle = (i / c.count) * Math.PI * 2 + (t * 0.05);
          const nx = c.x + Math.cos(angle) * c.r;
          const ny = c.y + Math.sin(angle) * c.r;

          ctx.strokeStyle = c.color;
          ctx.fillStyle = "rgba(12, 19, 36, 0.9)";
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Highlight selected central focal point in Neighborhood cluster
        if (c.id === "neighborhood") {
          ctx.globalAlpha = 1.0;
          ctx.fillStyle = c.color;
          ctx.shadowColor = c.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 9px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("London Fields", c.x, c.y + 20);
        }
      });

      ctx.globalAlpha = 1.0;
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [graphMode, contextFilter]);

  // Animated pulse for Spatial-Acoustic Fusion Matrix
  useEffect(() => {
    if (graphMode !== "fusion") return;
    const canvas = fusionCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const edges = [
      { from: "k-80", to: "k-4", label: "94%" },
      { from: "k-4", to: "s-ramp", label: "62%" },
      { from: "s-ramp", to: "s-jct", label: "82%" },
      { from: "i-100", to: "i-12", label: "88%" },
      { from: "i-12", to: "w-itpl", label: "56%" },
    ];

    const render = () => {
      t += 0.025;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Dot grid
      ctx.fillStyle = "rgba(148, 163, 184, 0.1)";
      for (let x = 20; x < w; x += 30) {
        for (let y = 20; y < h; y += 30) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      edges.forEach((edge, idx) => {
        const n1 = GRAPH_NODES.find((n) => n.id === edge.from)!;
        const n2 = GRAPH_NODES.find((n) => n.id === edge.to)!;

        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y);
        ctx.lineTo(n2.x, n2.y);
        ctx.stroke();

        const pulseT = (t * 0.8 + idx * 0.25) % 1;
        const px = n1.x + (n2.x - n1.x) * pulseT;
        const py = n1.y + (n2.y - n1.y) * pulseT;

        ctx.fillStyle = n1.color;
        ctx.shadowColor = n1.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        const midX = (n1.x + n2.x) / 2;
        const midY = (n1.y + n2.y) / 2;

        ctx.fillStyle = "rgba(8, 14, 30, 0.9)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(midX - 16, midY - 9, 32, 18, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(edge.label, midX, midY);
      });

      GRAPH_NODES.forEach((n) => {
        const ringPhase = (t * 0.6) % 1;
        const radius = 12 + ringPhase * 16;
        const alpha = 1 - ringPhase;

        ctx.strokeStyle = n.color;
        ctx.globalAlpha = alpha * 0.5;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        ctx.fillStyle = "#0c1324";
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = n.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(n.name, n.x, n.y + 24);
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [graphMode]);

  const handleInspect = (id?: string) => {
    if (onSelectReport) {
      onSelectReport(id || selectedLink.incidentA || "e1ceb1f1-33b1-d0dc-c552-d0a0b66f3507");
    }
  };

  const handleConfirm = () => {
    setConfirmedLinks((prev) => ({ ...prev, [selectedLink.id]: "confirmed" }));
    toast.success("Corroboration link confirmed! Evidence graph weights updated.");
  };

  const handleFlag = () => {
    setConfirmedLinks((prev) => ({ ...prev, [selectedLink.id]: "flagged" }));
    toast.info("Marked as false match. Correlation model notified.");
  };

  return (
    <div className="space-y-4 pt-1" data-testid="evidence-graph-view">
      {/* Top Banner with View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-white">
            {graphMode === "connected" ? "Connected evidence" : "Multi-Modal Evidence Fusion Engine"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {graphMode === "connected"
              ? "Follow the relationships between a detected sound, nearby reports, sensor observations, and city context."
              : "Correlating civic reports across YAMNet acoustic embeddings (35%), Haversine proximity (25%), temporal decay (15%), and citizen testimony (15%)."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle Pill */}
          <div className="flex items-center rounded-xl bg-[#0b1324] border border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setGraphMode("context_graph")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-mono font-medium transition-all cursor-pointer",
                graphMode === "context_graph"
                  ? "bg-cyan-500/25 text-cyan-200 border border-cyan-400/60 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              Context Graph (TrustGraph)
            </button>
            <button
              type="button"
              onClick={() => setGraphMode("connected")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-mono font-medium transition-all cursor-pointer",
                graphMode === "connected"
                  ? "bg-indigo-600/25 text-indigo-200 border border-indigo-400/60 shadow"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              Connected Evidence
            </button>
            <button
              type="button"
              onClick={() => setGraphMode("fusion")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-mono font-medium transition-all cursor-pointer",
                graphMode === "fusion"
                  ? "bg-violet-600/30 text-violet-200 border border-violet-400/50 shadow"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              Spatial-Acoustic Matrix
            </button>
          </div>

          <span className="text-xs font-mono text-cyan-300 font-semibold bg-[#0b1324] border border-slate-800 px-3 py-1.5 rounded-xl">
            6 linked records
          </span>
        </div>
      </div>

            {/* MODE 0: TrustGraph Context Graph (Matching Screenshot 3) */}
      {graphMode === "context_graph" && (
        <div className="rounded-3xl border border-slate-800 bg-[#080d19] overflow-hidden shadow-2xl space-y-0" data-testid="trustgraph-context-view">
          {/* Top Header Bar matching Screenshot 3 */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-800/80 px-4 py-2.5 bg-[#060a14] gap-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="size-6 rounded-lg bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-cyan-400">
                  <Network className="size-3.5" />
                </div>
                <div>
                  <span className="font-heading text-xs font-bold text-white tracking-wider">TrustGraph</span>
                  <span className="text-[9px] font-mono uppercase text-slate-500 ml-1.5">CONTEXT GRAPH DEMO</span>
                </div>
              </div>

              {/* Sub-Tabs */}
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono">
                <span className="text-cyan-300 font-bold px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40">
                  • Context Graph
                </span>
                <span className="text-slate-400 hover:text-slate-200 px-2 py-0.5 cursor-pointer">⚡ Agent Query</span>
                <span className="text-slate-400 hover:text-slate-200 px-2 py-0.5 cursor-pointer">• Explain</span>
                <span className="text-slate-400 hover:text-slate-200 px-2 py-0.5 cursor-pointer">Table Explorer</span>
                <span className="text-slate-400 hover:text-slate-200 px-2 py-0.5 cursor-pointer">Ontology</span>
              </div>
            </div>

            <div className="text-xs font-mono text-slate-400">
              565 entities · 701 relationships
            </div>
          </div>

          {/* Filter Pills Bar */}
          <div className="flex items-center gap-2 px-4 py-2 bg-[#070e1c] border-b border-slate-800/80 text-xs font-mono">
            <span className="text-[10px] text-slate-500 uppercase mr-1">FILTER:</span>
            {["All", "Atmosphere", "City", "Neighborhood", "Venue"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setContextFilter(cat)}
                className={cn(
                  "px-3 py-0.5 rounded-full text-xs font-mono transition-colors cursor-pointer",
                  contextFilter === cat
                    ? "bg-slate-200 text-slate-900 font-bold"
                    : "text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-slate-800"
                )}
              >
                {cat === "All" ? "All" : `• ${cat}`}
              </button>
            ))}
          </div>

          {/* Canvas + Right Drawer Grid */}
          <div className="grid grid-cols-12 min-h-[500px] relative">
            {/* Center Canvas Area with Clustered Circles */}
            <div className="col-span-12 lg:col-span-8 relative bg-[#050811] overflow-hidden flex items-center justify-center">
              <canvas
                ref={contextCanvasRef}
                width={720}
                height={500}
                className="w-full h-[500px] block cursor-crosshair"
              />

              {/* Bottom-left Zoom Control Pill */}
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1 text-xs font-mono text-slate-300 shadow">
                <span>{contextZoom}%</span>
                <div className="flex items-center gap-0.5 border-l border-slate-700 pl-1.5 ml-1">
                  <button
                    type="button"
                    onClick={() => setContextZoom((z) => Math.min(200, z + 10))}
                    className="p-0.5 hover:text-white"
                  >
                    <Plus className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setContextZoom((z) => Math.max(80, z - 10))}
                    className="p-0.5 hover:text-white"
                  >
                    <Minus className="size-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Side Slide-over Drawer (Matching Screenshot 3) */}
            <div className="col-span-12 lg:col-span-4 bg-[#0a101f] border-l border-slate-800/90 p-4 space-y-4 text-xs font-mono">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                  {CONTEXT_ENTITIES_DATA[selectedEntityId]?.type || "NEIGHBORHOOD ENTITY"}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedEntityId("london-fields")}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div>
                <div className="flex items-center gap-2 text-white font-heading text-lg font-bold">
                  <span className="size-2.5 rounded-full bg-slate-100" />
                  <span>{CONTEXT_ENTITIES_DATA[selectedEntityId]?.name || "London Fields"}</span>
                </div>
              </div>

              {/* PROPERTIES */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                  PROPERTIES
                </span>
                <div className="space-y-1 bg-[#070c17] p-2.5 rounded-xl border border-slate-800/80">
                  {CONTEXT_ENTITIES_DATA[selectedEntityId]?.properties.map((prop, idx) => (
                    <div key={idx} className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400">{prop.label}:</span>
                      <span className="text-slate-200 font-semibold">{prop.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* RELATIONSHIPS */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                  RELATIONSHIPS
                </span>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {CONTEXT_ENTITIES_DATA[selectedEntityId]?.relationships.map((rel, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#070c17] border border-slate-800/80 p-2 hover:border-cyan-500/50 hover:bg-[#0b162c] transition-colors cursor-pointer"
                    >
                      <div className="text-xs text-slate-200 font-bold flex items-center gap-1.5">
                        <span className="text-cyan-400 font-mono">{rel.dir}</span>
                        <span>{rel.target}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {rel.rel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 1: Connected Evidence Star Graph (Matching Screenshot 2) */}
      {graphMode === "connected" && (
        <div className="grid grid-cols-12 gap-5">
          {/* Left Canvas Area: Interactive Star Graph */}
          <div className="col-span-12 lg:col-span-8 rounded-3xl border border-slate-800/80 bg-[#0b1324] p-5 relative overflow-hidden shadow-[0_4px_30px_rgba(0,0,0,0.5)] min-h-[460px] flex items-center justify-center">
            {/* Background Dot Grid */}
            <div
              className="absolute inset-0 pointer-events-none opacity-20"
              style={{
                backgroundImage: "radial-gradient(#38bdf8 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
            />

            {/* SVG Connecting Dashed Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {STAR_NODES.slice(1).map((node) => {
                const center = STAR_NODES[0];
                return (
                  <line
                    key={node.id}
                    x1={`${center.x}%`}
                    y1={`${center.y}%`}
                    x2={`${node.x}%`}
                    y2={`${node.y}%`}
                    stroke="#0284c7"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    strokeOpacity="0.6"
                  />
                );
              })}
            </svg>

            {/* Center Node: Incident signal */}
            <div
              style={{ left: `${STAR_NODES[0].x}%`, top: `${STAR_NODES[0].y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <button
                type="button"
                onClick={() => setSelectedStarNode(STAR_NODES[0])}
                className={cn(
                  "flex items-center gap-2 rounded-2xl border px-4 py-2.5 shadow-2xl transition-all cursor-pointer backdrop-blur-md",
                  selectedStarNode.id === STAR_NODES[0].id
                    ? "bg-[#0a2744] border-cyan-400 text-cyan-200 ring-2 ring-cyan-400/50 shadow-[0_0_25px_rgba(6,182,212,0.5)] scale-105"
                    : "bg-[#0b1b36] border-slate-700 text-slate-300 hover:border-cyan-500"
                )}
              >
                <div className="size-5 rounded-full bg-cyan-500/30 flex items-center justify-center text-cyan-300">
                  <Bell className="size-3 animate-pulse" />
                </div>
                <span className="font-heading text-sm font-bold tracking-tight">Incident signal</span>
                <span className="rounded bg-cyan-950/80 px-1.5 py-0.5 text-[9px] font-mono text-cyan-300 border border-cyan-600/40">
                  Selected
                </span>
              </button>
            </div>

            {/* Peripheral Linked Nodes */}
            {STAR_NODES.slice(1).map((node) => {
              const isSelected = selectedStarNode.id === node.id;
              return (
                <div
                  key={node.id}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                >
                  <div
                    className={cn(
                      "flex items-center gap-2 rounded-2xl border px-3.5 py-2 transition-all backdrop-blur-md",
                      isSelected
                        ? "bg-[#0b2b4d] border-cyan-400 text-white ring-1 ring-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                        : "bg-[#081224]/90 border-slate-800 text-slate-300 hover:border-slate-600"
                    )}
                  >
                    <span className="text-sm">{node.icon}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedStarNode(node)}
                      className="font-heading text-xs font-bold hover:text-cyan-300 transition-colors text-left cursor-pointer"
                    >
                      {node.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStarNode(node);
                        handleInspect(node.id);
                      }}
                      className="text-[10px] font-mono text-cyan-400 hover:text-cyan-200 underline decoration-cyan-500/50 underline-offset-2 ml-1 cursor-pointer"
                    >
                      Open record
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Panel: Selected Record (Matching Screenshot 2) */}
          <div className="col-span-12 lg:col-span-4 rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <div className="size-3 rounded-full bg-cyan-400 ring-4 ring-cyan-400/20" />
                <h3 className="font-heading text-sm font-bold text-white tracking-tight">
                  Selected record
                </h3>
              </div>

              <div>
                <h4 className="font-heading text-lg font-bold text-white tracking-tight">
                  {selectedStarNode.label}
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  {selectedStarNode.description}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed mt-3 bg-[#080e1b] p-3 rounded-xl border border-slate-800/80">
                  {selectedStarNode.detail}
                </p>
              </div>

              {/* Source Confidence Box */}
              <div className="rounded-2xl border border-slate-800 bg-[#080e1b] p-4 flex items-center justify-between">
                <div>
                  <span className="block font-heading text-xs font-bold text-slate-200">
                    Source confidence
                  </span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">
                    Cross-checked against active listening points.
                  </span>
                </div>
                <div className="rounded-full bg-cyan-950/80 border border-cyan-400/60 px-3 py-1 font-mono text-xs text-cyan-300 font-bold shadow-[0_0_12px_rgba(6,182,212,0.3)]">
                  {selectedStarNode.confidenceStrength}
                </div>
              </div>
            </div>

            {/* Action Button: Open Incident Modal */}
            <button
              type="button"
              onClick={() => handleInspect(selectedStarNode.id)}
              className="w-full rounded-2xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white py-3 text-sm font-semibold shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Eye className="size-4" />
              <span>Inspect Full Incident Record</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: Spatial-Acoustic Fusion Matrix (Matching Screenshot 7) */}
      {graphMode === "fusion" && (
        <div className="space-y-4">
          <div className="grid grid-cols-12 gap-4">
            {/* Left Column: Spatial-Acoustic Correlation Matrix */}
            <div className="col-span-12 lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0b1324] p-4 space-y-4 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <GitFork className="size-4 text-cyan-400" />
                  <h3 className="font-heading text-sm font-bold text-slate-100">
                    Spatial-Acoustic Correlation Matrix
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  Interactive Nodes · Dynamic Pulse Flow
                </span>
              </div>

              {/* Dynamic Vector Graph Canvas */}
              <div className="relative rounded-xl overflow-hidden border border-slate-800/80 bg-[#080d1a] shadow-inner">
                <canvas
                  ref={fusionCanvasRef}
                  width={640}
                  height={320}
                  className="w-full h-80 block"
                />
              </div>

              {/* 4 Link Selector Cards */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {EVIDENCE_LINKS.map((link) => {
                  const isSelected = selectedLink.id === link.id;
                  const status = confirmedLinks[link.id];
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => setSelectedLink(link)}
                      className={cn(
                        "flex flex-col text-left p-2.5 rounded-xl border transition-all cursor-pointer relative",
                        isSelected
                          ? "bg-[#0b2438] border-cyan-400 text-white ring-1 ring-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]"
                          : "bg-[#080e1b] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200 truncate">{link.sourceWard}</span>
                        <span className="font-mono text-xs font-bold text-cyan-300">
                          {Math.round(link.fusionScore * 100)}%
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 truncate mt-1">
                        {link.sourceSound} ({link.sourceFreq})
                      </span>
                      {status && (
                        <span className="absolute top-2 right-12 text-[9px] font-mono uppercase text-emerald-400 font-bold">
                          ✓ {status}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Evidence Fusion Inspection */}
            <div className="col-span-12 lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b1324] p-4 space-y-4 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Eye className="size-4 text-cyan-400" />
                  <h3 className="font-heading text-sm font-bold text-slate-100">
                    Evidence Fusion Inspection
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-300">
                  <span>Score:</span>
                  <span className="text-sm bg-cyan-950/80 border border-cyan-800/40 px-2 py-0.5 rounded">
                    {Math.round(selectedLink.fusionScore * 100)}%
                  </span>
                </div>
              </div>

              {/* Transparent "Why Linked" Explanation */}
              <div className="rounded-xl border border-indigo-500/30 bg-[#0e172e] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <Activity className="size-3 text-cyan-400" />
                  <span>TRANSPARENT "WHY LINKED" EXPLANATION</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed font-sans">
                  {selectedLink.whyLinked}
                </p>
              </div>

              {/* Correlation Metric Breakdown */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                  CORRELATION METRIC BREAKDOWN
                </span>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Audio Cosine Similarity (YAMNet)</span>
                    <span className="text-cyan-300 font-bold">{Math.round(selectedLink.audioSim * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${selectedLink.audioSim * 100}%` }} />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Spatial Proximity ({selectedLink.spatialDistMeters}m away)</span>
                    <span className="text-violet-300 font-bold">{Math.round(selectedLink.spatialSim * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-violet-400 rounded-full" style={{ width: `${selectedLink.spatialSim * 100}%` }} />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Temporal Window ({selectedLink.temporalHours}h offset)</span>
                    <span className="text-teal-300 font-bold">{Math.round(selectedLink.temporalSim * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-teal-400 rounded-full" style={{ width: `${selectedLink.temporalSim * 100}%` }} />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Testimony Keyword Jaccard Overlap</span>
                    <span className="text-indigo-300 font-bold">{Math.round(selectedLink.textSim * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${selectedLink.textSim * 100}%` }} />
                  </div>
                </div>
              </div>

              {/* Correlated Incidents Box with Inspect Button */}
              <div className="rounded-xl border border-slate-800 bg-[#080e1b] p-3 flex items-center justify-between">
                <div>
                  <span className="block text-[9px] font-mono uppercase text-slate-500">CORRELATED INCIDENTS</span>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5 truncate max-w-[200px]">
                    #{selectedLink.incidentA.slice(0, 8)} ↔ #{selectedLink.incidentB.slice(0, 8)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleInspect(selectedLink.incidentA)}
                  className="flex items-center gap-1 text-xs font-mono text-cyan-300 hover:text-white bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <Eye className="size-3" />
                  <span>Inspect Report</span>
                </button>
              </div>

              {/* Human-in-the-Loop Feedback Actions */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 hover:bg-emerald-900/60 text-emerald-300 py-2.5 text-xs font-mono font-semibold transition-all cursor-pointer"
                >
                  <Check className="size-3.5" />
                  <span>Confirm Link</span>
                </button>
                <button
                  type="button"
                  onClick={handleFlag}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-rose-950/60 border border-rose-500/50 hover:bg-rose-900/60 text-rose-300 py-2.5 text-xs font-mono font-semibold transition-all cursor-pointer"
                >
                  <Flag className="size-3.5" />
                  <span>Flag False Match</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
