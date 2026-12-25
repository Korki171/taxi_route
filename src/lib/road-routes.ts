import routes from "./road-routes.json";
import { getPlace } from "./places";

export type LatLng = [number, number];

/** Google-Polyline (Genauigkeit 5) in Punkte. */
export function decodePolyline(s: string): LatLng[] {
  const out: LatLng[] = [];
  let i = 0, lat = 0, lng = 0;
  const next = () => {
    let shift = 0, n = 0, b: number;
    do { b = s.charCodeAt(i++) - 63; n |= (b & 31) << shift; shift += 5; } while (b >= 32);
    return n & 1 ? ~(n >> 1) : n >> 1;
  };
  while (i < s.length) { lat += next(); lng += next(); out.push([lat / 1e5, lng / 1e5]); }
  return out;
}

/** Straßenverlauf zwischen zwei Orten des Katalogs (scripts/road-routes.mjs); fehlt er, die gerade Verbindung. */
export function roadRoute(from: string, to: string): LatLng[] {
  const all = routes as Record<string, string>;
  const there = all[`${from}|${to}`], back = all[`${to}|${from}`];
  if (there) return decodePolyline(there);
  if (back) return decodePolyline(back).reverse();
  return [getPlace(from), getPlace(to)].flatMap((p) => (p ? [[p.lat, p.lng] as LatLng] : []));
}
