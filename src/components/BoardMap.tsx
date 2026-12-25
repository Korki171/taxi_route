"use client";

import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import type Leaflet from "leaflet";
import type { Map as GLMap } from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { LatLng } from "@/lib/road-routes";

export type BoardMapPoint = { id: string; name: string; lat: number; lng: number; jobs: { href: string; label: string; note: string }[] };
export type BoardMapRide = { id: string; path: LatLng[] };

const STYLE = "https://tiles.openfreemap.org/styles/dark";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Karte der Fahrten. In der Börse: ein Punkt je Abholort mit der Anzahl (Antippen zeigt die Fahrten) und jede Strecke als Linie;
 * die Fahrt unter dem Zeiger oder Fokus ([data-ride] in der Liste) wird rot. Auf der Auftragsseite: eine Strecke mit Start und Ziel.
 */
export function BoardMap({ points, rides, label }: { points: BoardMapPoint[]; rides: BoardMapRide[]; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  // Die Seite holt sich alle paar Sekunden neue Daten: Karte nur neu aufbauen, wenn sich wirklich etwas geändert hat
  const data = JSON.stringify({ points, rides });

  useEffect(() => {
    const box = el.current;
    if (!box) return;
    const { points, rides } = JSON.parse(data) as { points: BoardMapPoint[]; rides: BoardMapRide[] };
    let cancelled = false;
    let started = false;
    let m: Leaflet.Map | null = null;
    let pick: ((id: string) => void) | null = null;

    const onPick = (e: Event) => {
      const id = (e.target as Element).closest?.("[data-ride]")?.getAttribute("data-ride");
      if (id) pick?.(id);
    };

    const start = async () => {
      const L = await import("leaflet");
      await import("@maplibre/maplibre-gl-leaflet");
      if (cancelled) return;
      const map = (m = L.map(box, { scrollWheelZoom: false }));
      type WithGL = { maplibreGL?: (o: object) => Leaflet.Layer };
      const gl = ((L as unknown as { default?: WithGL }).default?.maplibreGL ?? (window as unknown as { L?: WithGL }).L?.maplibreGL)!;
      const all = [...points.map((p) => [p.lat, p.lng] as LatLng), ...rides.flatMap((r) => r.path)];
      if (all.length) map.fitBounds(L.latLngBounds(all), { paddingTopLeft: [70, 52], paddingBottomRight: [70, 44], maxZoom: 11, animate: false });
      else map.setView([47.3, 11.4], 8);
      const tiles = gl({
        style: STYLE,
        attribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
      }).addTo(map) as Leaflet.Layer & { getMaplibreMap: () => GLMap };
      // Der Kartenstil beschriftet englisch (Munich, Tyrol): auf deutsche Namen umstellen
      const base = tiles.getMaplibreMap();
      base.on("load", () => {
        for (const l of base.getStyle().layers) {
          if (l.type === "symbol" && JSON.stringify(l.layout?.["text-field"] ?? "").includes("name")) base.setLayoutProperty(l.id, "text-field", ["coalesce", ["get", "name:de"], ["get", "name"]]);
        }
      });

      if (rides.length > 1) for (const r of rides) L.polyline(r.path, { className: "map-road", interactive: false }).addTo(map);
      const under = L.polyline([], { className: "map-ride-under", interactive: false }).addTo(map);
      const line = L.polyline([], { className: "map-ride", interactive: false }).addTo(map);
      pick = (id) => {
        const path = rides.find((r) => r.id === id)?.path;
        if (!path) return;
        under.setLatLngs(path);
        line.setLatLngs(path);
        document.querySelectorAll("[data-ride]").forEach((n) => n.classList.toggle("on-map", n.getAttribute("data-ride") === id));
      };
      if (rides[0]) pick(rides[0].id);

      for (const p of points) {
        const n = p.jobs.length;
        const size = n ? 34 : 22;
        const icon = L.divIcon({ className: "", html: `<span class="${n ? "board-pin" : "board-stop"}">${n || ""}</span>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
        const marker = L.marker([p.lat, p.lng], { icon, title: n ? `${p.name}: ${n}` : p.name, keyboard: n > 0, interactive: n > 0 }).addTo(map);
        if (!n) { marker.bindTooltip(p.name, { permanent: true, direction: "top", offset: [0, -10], className: "map-place" }); continue; }
        const list = p.jobs.map((j) => `<li><a href="${esc(j.href)}">${esc(j.label)}</a><small>${esc(j.note)}</small></li>`).join("");
        marker.bindPopup(`<strong>${esc(p.name)}</strong><ul class="board-pop">${list}</ul>`, { maxWidth: 280 });
      }
      document.addEventListener("pointerover", onPick);
      document.addEventListener("focusin", onPick);
    };

    // Am Handy ist die Karte zu, bis man sie öffnet: dann auch nichts laden
    const seen = new ResizeObserver(() => {
      if (!box.offsetWidth) return;
      if (!started) { started = true; void start(); } else m?.invalidateSize();
    });
    seen.observe(box);
    return () => {
      cancelled = true;
      seen.disconnect();
      document.removeEventListener("pointerover", onPick);
      document.removeEventListener("focusin", onPick);
      m?.remove();
    };
  }, [data]);

  return <div ref={el} className="board-map" role="region" aria-label={label} />;
}
