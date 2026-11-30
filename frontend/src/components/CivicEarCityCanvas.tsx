import { useEffect, useRef, useState, useCallback } from "react";
import {
  AlertTriangle,
  Compass,
  Minus,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getOfflineQueue, type QueuedReportItem } from "@/lib/offlineQueue";
import { toast } from "sonner";

export interface Beacon {
  id: string;
  name: string;
  x: number; // 0 to 1
  y: number; // 0 to 1
  priority: "high" | "medium" | "low";
  confidence: number;
  label: string;
  anomalyTitle: string;
  reportId?: string;
  isOfflineQueued?: boolean;
}

const DEFAULT_CITY_BEACONS: Beacon[] = [
  {
    id: "b-central",
    name: "Central Zone",
    x: 0.46,
    y: 0.44,
    priority: "high",
    confidence: 92,
    label: "Possible Infrastructure Issue",
    anomalyTitle: "Water Main Rupture & Acoustic Anomaly",
    reportId: "rep-001",
  },
  {
    id: "b-west",
    name: "Western Zone",
    x: 0.32,
    y: 0.38,
    priority: "high",
    confidence: 88,
    label: "Underground Leak Pattern",
    anomalyTitle: "Sub-surface Leakage Spectrum",
    reportId: "rep-002",
  },
  {
    id: "b-east",
    name: "Eastern Tech Corridor",
    x: 0.62,
    y: 0.42,
    priority: "medium",
    confidence: 76,
    label: "Transformer Substation Hum",
    anomalyTitle: "Elevated Grid Vibration",
    reportId: "rep-003",
  },
  {
    id: "b-north",
    name: "Industrial Sector 4",
    x: 0.25,
    y: 0.58,
    priority: "low",
    confidence: 64,
    label: "Generator Exhaust Resonance",
    anomalyTitle: "Night Pump Over-revving",
    reportId: "rep-004",
  },
  {
    id: "b-south",
    name: "Silk Board Interchange",
    x: 0.53,
    y: 0.68,
    priority: "low",
    confidence: 71,
    label: "Flyover Expansion Joint Thud",
    anomalyTitle: "Heavy Axle Vibration",
    reportId: "rep-005",
  },
  {
    id: "b-outer",
    name: "Whitefield Metro Spur",
    x: 0.72,
    y: 0.52,
    priority: "high",
    confidence: 89,
    label: "Track Shear Acoustic Pulse",
    anomalyTitle: "Structural Rail Resonance",
    reportId: "rep-006",
  },
];

interface Building {
  gx: number;
  gy: number;
  w: number;
  d: number;
  h: number;
  color: string;
  sideColor: string;
  roofColor: string;
  spire?: boolean;
}

interface TrafficParticle {
  progress: number;
  speed: number;
  road: "x1" | "x2" | "y1" | "y2";
  direction: 1 | -1;
  color: string;
}

interface FloatingDust {
  x: number;
  y: number;
  z: number;
  speedZ: number;
  alpha: number;
}

interface Props {
  onSelectBeacon?: (beacon: Beacon) => void;
  activeBeaconId?: string;
}

const CACHE_STORAGE_KEY = "civic_city_overview_cache_v2";

export default function CivicEarCityCanvas({
  onSelectBeacon,
  activeBeaconId = "b-central",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Camera & View Transform State
  const [zoom, setZoom] = useState(1.05);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [angle, setAngle] = useState(0); // slight orbital rotation
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // Selected Beacon
  const [selectedId, setSelectedId] = useState<string>(activeBeaconId);

  // Offline Mode & Edge Cache State
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [isSystemOnline, setIsSystemOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [beacons, setBeacons] = useState<Beacon[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(CACHE_STORAGE_KEY);
        if (cached) return JSON.parse(cached);
      } catch {
        // fallback
      }
    }
    return DEFAULT_CITY_BEACONS;
  });

  // Track offline queue items to place them as local edge beacons on the 3D map
  const [queuedCount, setQueuedCount] = useState(0);

  // Sync beacons with offline queue
  const refreshBeaconsWithQueue = useCallback(() => {
    const queue = getOfflineQueue();
    setQueuedCount(queue.length);

    let merged = [...DEFAULT_CITY_BEACONS];

    // If there are queued reports created offline, place them dynamically onto the 3D map
    if (queue.length > 0) {
      queue.forEach((item: QueuedReportItem, idx: number) => {
        const angleOffset = (idx * 1.2) + 0.5;
        const radius = 0.22 + (idx % 3) * 0.08;
        const qx = Math.min(0.85, Math.max(0.15, 0.5 + Math.cos(angleOffset) * radius));
        const qy = Math.min(0.82, Math.max(0.2, 0.5 + Math.sin(angleOffset) * radius * 0.7));

        merged.push({
          id: item.id,
          name: `Local Edge Report #${item.id.slice(-4)}`,
          x: qx,
          y: qy,
          priority: "high",
          confidence: 94,
          label: "Offline Queued Report",
          anomalyTitle: item.acousticSummary || "Edge Acoustic Capture",
          reportId: item.id,
          isOfflineQueued: true,
        });
      });
    }

    setBeacons(merged);
    try {
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // storage quota safe
    }
  }, []);

  useEffect(() => {
    refreshBeaconsWithQueue();

    const handleQueueChange = () => refreshBeaconsWithQueue();
    window.addEventListener("offline-queue-changed", handleQueueChange);

    const handleOnline = () => {
      setIsSystemOnline(true);
      toast.success("Edge network connection restored! City telemetry live.");
    };
    const handleOffline = () => {
      setIsSystemOnline(false);
      setIsOfflineMode(true);
      toast.info("Network disconnected. Seamlessly switched to local edge 3D cache.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("offline-queue-changed", handleQueueChange);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshBeaconsWithQueue]);

  useEffect(() => {
    setSelectedId(activeBeaconId);
  }, [activeBeaconId]);

  const activeOfflineState = isOfflineMode || !isSystemOnline;

  const toggleOfflineMode = () => {
    const nextState = !isOfflineMode;
    setIsOfflineMode(nextState);
    if (nextState) {
      toast.info("Offline mode active: rendering purely from local edge digital twin cache.");
    } else {
      toast.success("Online cloud sync restored.");
    }
  };

  // Reset Camera View
  const handleResetCamera = () => {
    setZoom(1.05);
    setPan({ x: 0, y: 0 });
    setAngle(0);
  };

  // 3D Isometric Engine Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    // Generate high-density procedural 3D cyber city with towers, plazas, and spires
    const buildings: Building[] = [];
    const seed = 1337;
    let rng = seed;
    const pseudoRandom = () => {
      rng = (rng * 1664525 + 1013904223) % 4294967296;
      return rng / 4294967296;
    };

    for (let gx = -16; gx <= 16; gx += 2) {
      for (let gy = -10; gy <= 10; gy += 2) {
        // Leave main highway arteries and central plaza open
        const isHighwayX = Math.abs(gx) === 2 || Math.abs(gx) === 8;
        const isHighwayY = Math.abs(gy) === 0 || Math.abs(gy) === 6;
        const isCentralPlaza = Math.abs(gx) <= 2 && Math.abs(gy) <= 2;

        if (isHighwayX || isHighwayY || isCentralPlaza) continue;

        const distFromCenter = Math.hypot(gx, gy);
        // Taller towers near city center, tapering to outer districts
        const baseHeight = Math.max(18, 110 - distFromCenter * 5.2);
        const h = baseHeight + pseudoRandom() * 45;

        // Color palettes: Cyber midnight navy, deep sapphire, electric indigo
        const colorVar = pseudoRandom();
        let color = "#0d1733";
        let sideColor = "#091024";
        let roofColor = "#16234f";

        if (colorVar > 0.85) {
          color = "#132352";
          sideColor = "#0c1738";
          roofColor = "#1c3375";
        } else if (colorVar > 0.6) {
          color = "#1c1440";
          sideColor = "#120d2b";
          roofColor = "#2b1e61";
        }

        buildings.push({
          gx,
          gy,
          w: 22,
          d: 22,
          h,
          color,
          sideColor,
          roofColor,
          spire: h > 75 && colorVar > 0.5,
        });
      }
    }

    // Sort buildings from back to front for proper 3D depth occlusion
    buildings.sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));

    // Traffic light streaks on 4 avenues
    const traffic: TrafficParticle[] = [];
    for (let i = 0; i < 32; i++) {
      traffic.push({
        progress: Math.random(),
        speed: 0.003 + Math.random() * 0.005,
        road: (["x1", "x2", "y1", "y2"] as const)[Math.floor(Math.random() * 4)],
        direction: Math.random() > 0.5 ? 1 : -1,
        color: Math.random() > 0.4 ? "#00f0ff" : "#ec4899",
      });
    }

    // Floating digital dust particles
    const dust: FloatingDust[] = [];
    for (let i = 0; i < 28; i++) {
      dust.push({
        x: (Math.random() - 0.5) * 450,
        y: (Math.random() - 0.5) * 320,
        z: Math.random() * 120,
        speedZ: 0.15 + Math.random() * 0.35,
        alpha: 0.2 + Math.random() * 0.6,
      });
    }

    const render = () => {
      t += 0.02;
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      // Deep cyber atmospheric background with volumetric horizon glow
      const cx = w * 0.5 + pan.x;
      const cy = h * 0.52 + pan.y;

      const bgGrad = ctx.createRadialGradient(cx, cy * 0.85, 40, cx, cy, w * 0.75);
      bgGrad.addColorStop(0, "#0e1a38");
      bgGrad.addColorStop(0.45, "#081026");
      bgGrad.addColorStop(1, "#030611");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 3D Isometric projection math with slight camera rotation angle
      const cosA = Math.cos(Math.PI / 6 + angle);
      const sinA = Math.sin(Math.PI / 6 + angle);

      const isoX = (x: number, y: number, _z = 0) =>
        (x - y) * cosA * 1.55 * zoom + cx;
      const isoY = (x: number, y: number, z = 0) =>
        (x + y) * sinA * 0.95 * zoom + cy - z * zoom;

      // Draw Glowing Multi-Lane Highway System with Moving Neon Traffic
      ctx.save();
      const drawRoad = (p1: [number, number], p2: [number, number], strokeColor: string, isMajor: boolean) => {
        ctx.beginPath();
        ctx.moveTo(isoX(p1[0], p1[1]), isoY(p1[0], p1[1]));
        ctx.lineTo(isoX(p2[0], p2[1]), isoY(p2[0], p2[1]));
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = (isMajor ? 2.5 : 1.2) * zoom;
        ctx.stroke();
      };

      // Arterial grid lines
      for (let i = -16; i <= 16; i += 2) {
        const isMain = Math.abs(i) === 2 || Math.abs(i) === 8 || i === 0;
        const colorX = isMain ? "rgba(0, 240, 255, 0.4)" : "rgba(30, 58, 138, 0.2)";
        const colorY = isMain ? "rgba(168, 85, 247, 0.4)" : "rgba(30, 58, 138, 0.2)";
        drawRoad([i * 18, -180], [i * 18, 180], colorX, isMain);
        drawRoad([-180, i * 18], [180, i * 18], colorY, isMain);
      }

      // Moving traffic streaks
      traffic.forEach((p) => {
        p.progress = (p.progress + p.speed * p.direction + 1) % 1;
        const pos = (p.progress - 0.5) * 360;
        let rx = 0;
        let ry = 0;

        if (p.road === "x1") {
          rx = 2 * 18;
          ry = pos;
        } else if (p.road === "x2") {
          rx = -2 * 18;
          ry = -pos;
        } else if (p.road === "y1") {
          rx = pos;
          ry = 0;
        } else {
          rx = -pos;
          ry = 6 * 18;
        }

        const tx = isoX(rx, ry, 1);
        const ty = isoY(rx, ry, 1);

        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(tx, ty, 1.8 * zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });
      ctx.restore();

      // Render 3D Extruded Buildings
      buildings.forEach((b) => {
        const bx = b.gx * 18;
        const by = b.gy * 18;
        const bw = b.w;
        const bd = b.d;
        const bh = b.h;

        // 3D base coordinates
        const p0x = isoX(bx, by);
        const p0y = isoY(bx, by);
        const p1x = isoX(bx + bw, by);
        const p1y = isoY(bx + bw, by);
        const p2x = isoX(bx + bw, by + bd);
        const p2y = isoY(bx + bw, by + bd);
        const p3x = isoX(bx, by + bd);
        const p3y = isoY(bx, by + bd);

        // 3D roof coordinates (elevated by bh)
        const r0x = isoX(bx, by, bh);
        const r0y = isoY(bx, by, bh);
        const r1x = isoX(bx + bw, by, bh);
        const r1y = isoY(bx + bw, by, bh);
        const r2x = isoX(bx + bw, by + bd, bh);
        const r2y = isoY(bx + bw, by + bd, bh);
        const r3x = isoX(bx, by + bd, bh);
        const r3y = isoY(bx, by + bd, bh);

        // Left Face
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.lineTo(r0x, r0y);
        ctx.lineTo(r3x, r3y);
        ctx.lineTo(p3x, p3y);
        ctx.closePath();
        ctx.fill();

        // Right Face (with subtle ambient light)
        ctx.fillStyle = b.sideColor;
        ctx.beginPath();
        ctx.moveTo(p3x, p3y);
        ctx.lineTo(r3x, r3y);
        ctx.lineTo(r2x, r2y);
        ctx.lineTo(p2x, p2y);
        ctx.closePath();
        ctx.fill();

        // Roof Top Face
        ctx.fillStyle = b.roofColor;
        ctx.beginPath();
        ctx.moveTo(r0x, r0y);
        ctx.lineTo(r1x, r1y);
        ctx.lineTo(r2x, r2y);
        ctx.lineTo(r3x, r3y);
        ctx.closePath();
        ctx.fill();

        // Glowing Window Lights on Skyscraper Façades
        if (bh > 40) {
          const winAlpha = 0.5 + Math.sin(t * 1.5 + bx * 0.1) * 0.35;
          ctx.fillStyle = b.gx % 3 === 0 ? `rgba(0, 240, 255, ${winAlpha})` : `rgba(168, 85, 247, ${winAlpha})`;
          const midX = (r3x + r2x) / 2;
          const midY = (r3y + r2y) / 2;
          ctx.fillRect(midX - 2, midY + 4, 1.8, 1.8);
          ctx.fillRect(midX + 2, midY + 12, 1.8, 1.8);
          ctx.fillRect(midX - 2, midY + 20, 1.8, 1.8);
        }

        // Rooftop Telemetry Antenna Spire
        if (b.spire) {
          const spireTopX = (r0x + r2x) / 2;
          const spireTopY = (r0y + r2y) / 2 - 16 * zoom;
          ctx.strokeStyle = "rgba(0, 240, 255, 0.75)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo((r0x + r2x) / 2, (r0y + r2y) / 2);
          ctx.lineTo(spireTopX, spireTopY);
          ctx.stroke();

          // Blinking red/cyan aviation beacon
          const beaconBlink = Math.sin(t * 4 + bx) > 0.4;
          if (beaconBlink) {
            ctx.fillStyle = "#f43f5e";
            ctx.beginPath();
            ctx.arc(spireTopX, spireTopY, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      // Render Floating Atmospheric Data Dust
      dust.forEach((d) => {
        d.z = (d.z + d.speedZ) % 140;
        const dx = isoX(d.x, d.y, d.z);
        const dy = isoY(d.x, d.y, d.z);
        ctx.fillStyle = `rgba(0, 240, 255, ${d.alpha * 0.4})`;
        ctx.fillRect(dx, dy, 1.5, 1.5);
      });

      // Render 3D Acoustic Pulse Beacons & Volumetric Light Columns
      beacons.forEach((beacon) => {
        const bx = beacon.x * w;
        const by = beacon.y * h;
        const isSelected = beacon.id === selectedId;

        let primaryColor = "rgba(0, 240, 255, 1)";
        let ringBaseColor = "0, 240, 255";
        let shadowColor = "#00f0ff";

        if (beacon.isOfflineQueued) {
          primaryColor = "rgba(168, 85, 247, 1)";
          ringBaseColor = "168, 85, 247";
          shadowColor = "#a855f7";
        } else if (beacon.priority === "high") {
          primaryColor = "rgba(244, 63, 94, 1)";
          ringBaseColor = "244, 63, 94";
          shadowColor = "#f43f5e";
        } else if (beacon.priority === "medium") {
          primaryColor = "rgba(245, 158, 11, 1)";
          ringBaseColor = "245, 158, 11";
          shadowColor = "#f59e0b";
        }

        ctx.save();

        // 3D Volumetric Acoustic Beam projecting upwards into the night sky
        if (beacon.priority === "high" || isSelected) {
          const beamH = 110 * zoom;
          const beamGrad = ctx.createLinearGradient(bx, by, bx, by - beamH);
          beamGrad.addColorStop(0, `rgba(${ringBaseColor}, 0.45)`);
          beamGrad.addColorStop(0.4, `rgba(${ringBaseColor}, 0.2)`);
          beamGrad.addColorStop(1, "transparent");

          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(bx - 12 * zoom, by);
          ctx.lineTo(bx - 3 * zoom, by - beamH);
          ctx.lineTo(bx + 3 * zoom, by - beamH);
          ctx.lineTo(bx + 12 * zoom, by);
          ctx.closePath();
          ctx.fill();
        }

        // Concentric expanding shockwave rings on the 3D ground plane
        for (let r = 0; r < 3; r++) {
          const phase = ((t * 0.75 + r * 0.33) % 1);
          const radius = (16 + phase * 75) * (isSelected ? 1.3 : 1.0) * zoom;
          const alpha = (1 - phase) * 0.75;

          ctx.beginPath();
          ctx.ellipse(bx, by, radius, radius * 0.52, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${ringBaseColor}, ${alpha})`;
          ctx.lineWidth = 1.8;
          ctx.stroke();

          if (phase < 0.45) {
            ctx.fillStyle = `rgba(${ringBaseColor}, ${(0.45 - phase) * 0.3})`;
            ctx.fill();
          }
        }

        // Center Pin Base Ground Flare
        const flare = ctx.createRadialGradient(bx, by, 2, bx, by, 25 * zoom);
        flare.addColorStop(0, primaryColor);
        flare.addColorStop(0.5, `rgba(${ringBaseColor}, 0.35)`);
        flare.addColorStop(1, "transparent");
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(bx, by, 25 * zoom, 0, Math.PI * 2);
        ctx.fill();

        // Floating 3D Holographic Marker with Bobbing Physics
        const pinY = by - 16 * zoom + Math.sin(t * 3.2 + beacon.x * 12) * 4;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = isSelected ? 24 : 14;

        // Outer glow circle
        ctx.beginPath();
        ctx.arc(bx, pinY, 12 * zoom, 0, Math.PI * 2);
        ctx.fillStyle = primaryColor;
        ctx.fill();

        // High-contrast white border
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        // Exclamation / Icon symbol
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${Math.round(11 * zoom)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(beacon.isOfflineQueued ? "⚡" : "!", bx, pinY);

        ctx.restore();

        // 3D Callout Billboard for Selected Beacon (Matching Screenshot 1 exactly)
        if (isSelected) {
          ctx.save();
          const tipX = bx + 36 * zoom;
          const tipY = pinY - 44 * zoom;
          const tipW = 210 * zoom;
          const tipH = 50 * zoom;

          // Angled dashed pointer line connecting to beacon
          ctx.beginPath();
          ctx.moveTo(bx + 12 * zoom, pinY - 4 * zoom);
          ctx.lineTo(tipX - 10 * zoom, tipY + tipH * 0.55);
          ctx.strokeStyle = primaryColor;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Glassmorphic billboard container
          ctx.fillStyle = "rgba(8, 14, 30, 0.95)";
          ctx.strokeStyle = primaryColor;
          ctx.lineWidth = 1.4;
          ctx.shadowColor = shadowColor;
          ctx.shadowBlur = 18;

          const rad = 8 * zoom;
          ctx.beginPath();
          ctx.moveTo(tipX + rad, tipY);
          ctx.lineTo(tipX + tipW - rad, tipY);
          ctx.quadraticCurveTo(tipX + tipW, tipY, tipX + tipW, tipY + rad);
          ctx.lineTo(tipX + tipW, tipY + tipH - rad);
          ctx.quadraticCurveTo(tipX + tipW, tipY + tipH, tipX + tipW - rad, tipY + tipH);
          ctx.lineTo(tipX + rad, tipY + tipH);
          ctx.quadraticCurveTo(tipX, tipY + tipH, tipX, tipY + tipH - rad);
          ctx.lineTo(tipX, tipY + rad);
          ctx.quadraticCurveTo(tipX, tipY, tipX + rad, tipY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Text content inside billboard
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#ffffff";
          ctx.font = `bold ${Math.round(11 * zoom)}px sans-serif`;
          ctx.textAlign = "left";
          ctx.fillText(
            beacon.isOfflineQueued ? `⚡ ${beacon.label}` : `! ${beacon.label}`,
            tipX + 12 * zoom,
            tipY + 19 * zoom
          );

          ctx.fillStyle = "#94a3b8";
          ctx.font = `${Math.round(10 * zoom)}px monospace`;
          ctx.fillText("Confidence: ", tipX + 12 * zoom, tipY + 36 * zoom);

          ctx.fillStyle = "#38bdf8";
          ctx.font = `bold ${Math.round(10.5 * zoom)}px monospace`;
          ctx.fillText(`${beacon.confidence}%`, tipX + 80 * zoom, tipY + 36 * zoom);

          if (beacon.isOfflineQueued) {
            ctx.fillStyle = "#c084fc";
            ctx.font = `bold ${Math.round(9 * zoom)}px monospace`;
            ctx.fillText("[Edge Cache]", tipX + 126 * zoom, tipY + 36 * zoom);
          }

          ctx.restore();
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [zoom, pan, angle, selectedId, beacons]);

  // Mouse pan and drag handling
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    setPan({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div className="relative size-full overflow-hidden rounded-2xl bg-[#060a17] select-none" data-testid="city-overview-canvas-container">
      {/* Top Left: City Overview Header + Offline/Edge Telemetry Badge */}
      <div className="absolute top-3 left-4 z-20 flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 rounded-xl bg-slate-950/85 border border-slate-700/60 px-3 py-1.5 backdrop-blur-md shadow-lg">
          <span className="flex size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
          <span className="font-heading text-sm font-bold text-white flex items-center gap-1.5">
            City Overview
          </span>
        </div>

        {/* Offline / Edge Mode Toggle Pill */}
        <button
          type="button"
          onClick={toggleOfflineMode}
          title={activeOfflineState ? "Using Edge Digital Twin Cache (Offline Mode Active)" : "Connected to City Cloud Telemetry"}
          className={cn(
            "flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-mono font-medium transition-all backdrop-blur-md shadow-md cursor-pointer",
            activeOfflineState
              ? "bg-amber-950/40 border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
              : "bg-emerald-950/40 border-emerald-500/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
          )}
        >
          {activeOfflineState ? <WifiOff className="size-3.5 text-amber-400" /> : <Wifi className="size-3.5 text-emerald-400" />}
          <span>{activeOfflineState ? "Offline Mode (Edge Cache)" : "Live Telemetry"}</span>
          {queuedCount > 0 && (
            <span className="ml-1 rounded-full bg-purple-500/30 border border-purple-400 px-1.5 py-0.2 text-[10px] text-purple-200">
              +{queuedCount}
            </span>
          )}
        </button>
      </div>

      {/* Top Right: Timeframe Selector */}
      <div className="absolute top-3 right-4 z-20">
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/85 border border-slate-700/60 px-3 py-1.5 text-xs font-mono text-slate-300 backdrop-blur-md shadow-lg">
          <span>Last 24 Hours</span>
          <span className="text-slate-500 text-[10px]">▼</span>
        </div>
      </div>

      {/* HTML5 Canvas with 3D Cyber City */}
      <canvas
        ref={canvasRef}
        width={780}
        height={395}
        className="size-full cursor-grab active:cursor-grabbing block"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = (e.clientX - rect.left) / rect.width;
          const clickY = (e.clientY - rect.top) / rect.height;

          // Find closest beacon to the click
          let closest = beacons[0];
          let minDist = Infinity;
          beacons.forEach((b) => {
            const dist = (b.x - clickX) ** 2 + (b.y - clickY) ** 2;
            if (dist < minDist) {
              minDist = dist;
              closest = b;
            }
          });

          setSelectedId(closest.id);
          if (onSelectBeacon) onSelectBeacon(closest);
        }}
      />

      {/* Bottom Left Legend */}
      <div className="absolute bottom-3 left-4 z-20 flex items-center gap-3 rounded-xl bg-slate-950/90 border border-slate-800/80 px-3 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md shadow-lg">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
          <span>High Priority</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          <span>Medium</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          <span>Low</span>
        </div>
        {queuedCount > 0 && (
          <div className="flex items-center gap-1.5 border-l border-slate-800 pl-2">
            <span className="size-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_#c084fc]" />
            <span className="text-purple-300">Edge Queued</span>
          </div>
        )}
      </div>

      {/* Bottom Right Zoom, Orbit, and Reset Controls */}
      <div className="absolute bottom-3 right-4 z-20 flex flex-col items-center gap-1.5">
        <div className="flex flex-col rounded-xl bg-slate-950/90 border border-slate-800 p-0.5 backdrop-blur-md shadow-lg">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(z + 0.15, 1.8))}
            className="grid size-7 place-items-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            title="Zoom In"
          >
            <Plus className="size-3.5" />
          </button>
          <div className="h-px bg-slate-800" />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(z - 0.15, 0.65))}
            className="grid size-7 place-items-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <Minus className="size-3.5" />
          </button>
          <div className="h-px bg-slate-800" />
          <button
            type="button"
            onClick={handleResetCamera}
            className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-cyan-300 transition-colors cursor-pointer"
            title="Reset Perspective"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAngle((a) => (a + 0.15) % (Math.PI * 2))}
          className="grid size-7 place-items-center rounded-xl bg-slate-950/90 border border-slate-800 text-cyan-400 hover:text-white backdrop-blur-md shadow-lg cursor-pointer"
          title="Orbit Camera Perspective (N)"
        >
          <Compass className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
