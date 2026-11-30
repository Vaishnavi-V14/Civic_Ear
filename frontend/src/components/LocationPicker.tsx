import { useEffect } from "react";
import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { CARTO_ATTRIBUTION, CARTO_DARK } from "@/lib/civic";

interface LatLng { lat: number; lng: number }

function Recenter({ center }: { center: LatLng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], Math.max(map.getZoom(), 14), { animate: true });
  }, [center.lat, center.lng, map]);
  return null;
}

function ClickToPick({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

export default function LocationPicker({ point, onPick }: { point: LatLng; onPick: (p: LatLng) => void }) {
  return (
    <div className="relative h-56 overflow-hidden rounded-xl border border-slate-700/50" data-testid="location-picker-map">
      <MapContainer center={[point.lat, point.lng]} zoom={14} className="absolute inset-0 h-full w-full" scrollWheelZoom={false}>
        <TileLayer url={CARTO_DARK} attribution={CARTO_ATTRIBUTION} subdomains="abcd" maxZoom={19} />
        <Recenter center={point} />
        <ClickToPick onPick={onPick} />
        <CircleMarker center={[point.lat, point.lng]} radius={10} pathOptions={{ color: "#2DD4BF", fillColor: "#8B5CF6", fillOpacity: 0.9, weight: 3 }} />
      </MapContainer>
      <div className="glass pointer-events-none absolute bottom-2 left-2 z-[500] rounded-lg px-2 py-1 font-mono text-[10px] text-slate-300">
        {point.lat.toFixed(4)}, {point.lng.toFixed(4)} · tap map to adjust
      </div>
    </div>
  );
}
