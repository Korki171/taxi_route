// Straßenverläufe zwischen allen Orten des Katalogs vorberechnen: node scripts/road-routes.mjs
// Nach neuen Orten in src/lib/places.ts erneut ausführen; Vorhandenes bleibt stehen. Quelle: OSRM, Daten © OpenStreetMap (ODbL).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const out = "src/lib/road-routes.json";
// Douglas-Peucker: rund 100 m Abweichung reichen für die Karte
const thin = (p, tol = 0.0012) => {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let far = 0, at = 0;
  p.forEach((q, i) => { const d = dx || dy ? Math.abs(dy * (q[0] - a[0]) - dx * (q[1] - a[1])) / len : Math.hypot(q[0] - a[0], q[1] - a[1]); if (d > far) { far = d; at = i; } });
  return far <= tol ? [a, b] : [...thin(p.slice(0, at + 1), tol).slice(0, -1), ...thin(p.slice(at), tol)];
};
const encode = (points) => {
  let out = "", prev = [0, 0];
  for (const [lng, lat] of points) for (const [k, v] of [[0, Math.round(lat * 1e5)], [1, Math.round(lng * 1e5)]]) {
    let n = v - prev[k]; prev[k] = v; n = n < 0 ? ~(n << 1) : n << 1;
    while (n >= 32) { out += String.fromCharCode((32 | (n & 31)) + 63); n >>= 5; }
    out += String.fromCharCode(n + 63);
  }
  return out;
};
const places = [...readFileSync("src/lib/places.ts", "utf8").matchAll(/id: "([^"]+)".*?lat: ([\d.]+), lng: ([\d.]+)/g)].map(([, id, lat, lng]) => ({ id, at: `${lng},${lat}` }));
const routes = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) {
  const key = `${a.id}|${b.id}`;
  if (routes[key]) continue;
  const r = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a.at};${b.at}?overview=full&geometries=geojson`)).json();
  if (r.code !== "Ok") throw new Error(`${key}: ${r.code}`);
  routes[key] = encode(thin(r.routes[0].geometry.coordinates));
  writeFileSync(out, JSON.stringify(routes, null, 0).replaceAll('","', '",\n"'));
  await new Promise((res) => setTimeout(res, 1000)); // öffentlicher Dienst: höchstens eine Anfrage je Sekunde
}
console.log(Object.keys(routes).length, "Strecken");
