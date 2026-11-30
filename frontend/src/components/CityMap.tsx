import { useMemo, useState } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Circle, CircleMarker, MapContainer, Marker, TileLayer, Tooltip } from "react-leaflet";
import { Flame, Layers, MapPin } from "lucide-react";
import { BENGALURU_CENTER, CARTO_ATTRIBUTION, CARTO_DARK, LEVEL_STYLES } from "@/lib/civic";
import type { Hotspot, Report } from "@/lib/types";
import { cn } from "@/lib/utils";

const HOTSPOT_HEX: Record<Hotspot["level"], string> = { critical: "#F43F5E", elevated: "#F59E0B", watch: "#8B5CF6" };

function hotspotIcon(h: Hotspot) {
  return L.divIcon({
    className: "",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<div class="hotspot-pin ${h.level}"><span class="ring"></span><span class="core">${h.active_count}</span></div>`,
  });
}

interface Props {
  reports: Report[];
  hotspots: Hotspot[];
  onSelect: (id: string) => void;
}

export default function CityMap({ reports, hotspots, onSelect }: Props) {
  const [showMarkers, setShowMarkers] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showResolved, setShowResolved] = useState(false);

  const visible = useMemo(
    () => reports.filter((r) => showResolved || r.status !== "resolved"),
    [reports, showResolved],
  );

  const toggles = [
    { key: "markers", label: "Incidents", icon: MapPin, on: showMarkers, set: setShowMarkers },
    { key: "hotspots", label: "Hotspots", icon: Flame, on: showHotspots, set: setShowHotspots },
    { key: "resolved", label: "Resolved", icon: Layers, on: showResolved, set: setShowResolved },
  ];

  return (
    <div className="relative h-full min-h-[460px] overflow-hidden rounded-2xl" data-testid="city-map" role="region" aria-label="Bengaluru incident map">
      <MapContainer center={BENGALURU_CENTER} zoom={12} scrollWheelZoom className="absolute inset-0 h-full w-full" zoomControl={false}>
        <TileLayer url={CARTO_DARK} attribution={CARTO_ATTRIBUTION} subdomains="abcd" maxZoom={19} />

        {showHotspots &&
          hotspots.map((h) => (
            <Circle
              key={`area-${h.ward}`}
              center={[h.lat, h.lng]}
              radius={350 + h.active_count * 70}
              pathOptions={{ color: HOTSPOT_HEX[h.level], weight: 1, opacity: 0.5, fillOpacity: 0.12, dashArray: "4 6" }}
            />
          ))}

        {showMarkers &&
          visible.map((r) => (
            <CircleMarker
              key={r.id}
              center={[r.lat, r.lng]}
              radius={4 + r.priority_score / 18}
              pathOptions={{
                color: r.status === "resolved" ? "#334155" : LEVEL_STYLES[r.priority_level].hex,
                fillColor: r.status === "resolved" ? "#475569" : LEVEL_STYLES[r.priority_level].hex,
                fillOpacity: r.status === "resolved" ? 0.4 : 0.8,
                weight: 1.5,
                className: "incident-marker",
              }}
              eventHandlers={{ click: () => onSelect(r.id) }}
            >
              <Tooltip className="cp-tooltip" direction="top" offset={[0, -6]}>
                <div className="font-semibold">{r.title}</div>
                <div className="text-[11px] text-slate-400">
                  Priority {r.priority_score} · {LEVEL_STYLES[r.priority_level].label}
                </div>
              </Tooltip>
            </CircleMarker>
          ))}

        {showHotspots &&
          hotspots
            .filter((h) => h.level !== "watch" || h.emerging)
            .map((h) => (
              <Marker key={`pin-${h.ward}`} position={[h.lat, h.lng]} icon={hotspotIcon(h)} zIndexOffset={1000}>
                <Tooltip className="cp-tooltip" direction="right" offset={[16, 0]}>
                  <div className="font-semibold">{h.ward} hotspot</div>
                  <div className="text-[11px] text-slate-400">
                    {h.active_count} active · top: {h.top_category}
                    {h.emerging ? ` · ▲ ${h.growth_pct}% this week` : ""}
                  </div>
                </Tooltip>
              </Marker>
            ))}
      </MapContainer>

      {/* Layer toggles */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] flex flex-wrap items-start justify-between gap-2">
        <div className="glass pointer-events-auto flex items-center gap-1 rounded-xl p-1">
          {toggles.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => t.set(!t.on)}
              data-testid={`map-toggle-${t.key}`}
              aria-pressed={t.on}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-200",
                t.on ? "bg-violet-500/25 text-violet-100" : "text-slate-400 hover:text-slate-200",
              )}
            >
              <t.icon className="size-3.5" />
              {t.label}
            </button>
          ))}
        </div>
        <div className="glass pointer-events-auto rounded-xl px-3 py-2" data-testid="map-legend">
          <div className="label-mono mb-1.5">Priority</div>
          <div className="flex gap-3">
            {(["critical", "high", "medium", "low"] as const).map((lvl) => (
              <span key={lvl} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <span className={cn("size-2 rounded-full", LEVEL_STYLES[lvl].dot)} />
                {LEVEL_STYLES[lvl].label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="glass absolute bottom-3 left-3 z-[500] rounded-xl px-3 py-2 font-mono text-[11px] text-slate-300" data-testid="map-visible-count">
        {visible.length} incidents · {hotspots.length} ward clusters
      </div>
    </div>
  );
}
