import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { HEATMAP_DATA } from "@/lib/waterAnalysis";
import { MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";

export default function HeatmapPage() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    import("leaflet").then((L) => {
      const map = L.map(mapRef.current!, { scrollWheelZoom: true }).setView([22.5, 78.5], 5);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      HEATMAP_DATA.forEach((point) => {
        const color = point.quality >= 65 ? "#22c55e" : point.quality >= 40 ? "#f59e0b" : "#ef4444";
        const status = point.quality >= 65 ? "Safe" : point.quality >= 40 ? "Moderate" : "Contaminated";

        const circle = L.circleMarker([point.lat, point.lng], {
          radius: 12,
          fillColor: color,
          color: color,
          weight: 2,
          opacity: 0.9,
          fillOpacity: 0.5,
        }).addTo(map);

        circle.bindPopup(`
          <div style="font-family: 'Space Grotesk', sans-serif; min-width: 180px;">
            <strong style="font-size: 14px;">${point.name}</strong><br/>
            <span style="color: ${color}; font-weight: 600; font-size: 16px;">${point.quality}/100</span>
            <span style="margin-left: 8px; font-size: 12px; padding: 2px 8px; border-radius: 10px; background: ${color}22; color: ${color};">${status}</span>
            <br/><span style="font-size: 11px; color: #666;">Lat: ${point.lat.toFixed(4)}, Lng: ${point.lng.toFixed(4)}</span>
          </div>
        `);
      });

      mapInstance.current = map;
    });

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-xl overflow-hidden">
        <div ref={mapRef} className="w-full h-[calc(100vh-200px)] min-h-[500px]" />
      </motion.div>

      {/* Legend */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel rounded-xl p-4">
        <h4 className="font-heading font-semibold mb-3 flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> Water Quality Legend</h4>
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-safe" /><span className="text-sm">Safe (65-100)</span></div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-warning" /><span className="text-sm">Moderate (40-64)</span></div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-danger" /><span className="text-sm">Contaminated (0-39)</span></div>
        </div>
      </motion.div>

      {/* Location List */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-panel rounded-xl p-4">
        <h4 className="font-heading font-semibold mb-3">Monitored Locations</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {HEATMAP_DATA.sort((a, b) => a.quality - b.quality).map((p) => (
            <div key={p.name} className={`rounded-lg border px-3 py-2 text-sm flex items-center justify-between ${p.quality >= 65 ? "status-safe" : p.quality >= 40 ? "status-warning" : "status-danger"}`}>
              <span className="truncate mr-2">{p.name}</span>
              <span className="font-bold">{p.quality}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
