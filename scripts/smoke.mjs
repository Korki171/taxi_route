/**
 * Kurzer Rauchtest gegen eine laufende App, ändert nichts:
 *   node scripts/smoke.mjs http://localhost:3000
 *   node scripts/smoke.mjs https://www.transferborsa.com
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const checks = [
  ["/", 200, "Transferborsa"], ["/preise", 200, "Transferborsa"], ["/login", 200, 'name="password"'], ["/register", 200, "<form"],
  ["/impressum", 200], ["/datenschutz", 200], ["/nutzungsbedingungen", 200],
  ["/robots.txt", 200, "Sitemap:"], ["/sitemap.xml", 200, "/preise"], ["/opengraph-image", 200], ["/api/health", 200, '"ok":true'],
  ["/gibt-es-nicht", 404], ["/bestellen/ungueltig", 404],
  // Ohne Anmeldung kommt niemand hinein
  ["/dashboard", 307], ["/boerse", 307], ["/admin", 307], ["/konto", 307], ["/api/fleet/live", 401],
];
const errors = [];
await Promise.all(checks.map(async ([path, status, text]) => {
  const res = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
  const body = await res.text();
  if (res.status !== status) errors.push(`${path}: Status ${res.status} statt ${status}`);
  else if (text && !body.includes(text)) errors.push(`${path}: „${text}“ fehlt`);
  if (path === "/") for (const h of ["content-security-policy", "strict-transport-security", "x-content-type-options"]) if (!res.headers.has(h)) errors.push(`Header ${h} fehlt`);
}));
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`${checks.length} Prüfungen in Ordnung: ${base}`);
