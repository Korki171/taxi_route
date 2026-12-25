import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Transferborsa: Fahrten abgeben. Fahrten übernehmen.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Vorschaubild beim Teilen von Links; entsteht einmal beim Bauen. */
export default async function OgImage() {
  const serif = await readFile(join(process.cwd(), "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#000", color: "#f0efea", fontFamily: "Serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 56 }}>
          <svg width="78" height="61" viewBox="4 11 56 44" fill="#f0efea"><path d="M4 11H30V27H20Q7 27 4 11Z" /><path d="M60 11H34V27H44Q57 27 60 11Z" /><path d="M25 33H39V55H25Z" /></svg>
          Transferborsa
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 124, lineHeight: 1 }}>
          <span>Fahrten abgeben.</span>
          <span>Fahrten übernehmen.</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Serif", data: serif }] },
  );
}
