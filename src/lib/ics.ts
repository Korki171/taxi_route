/** Text im Kalenderformat (RFC 5545): Sonderzeichen maskieren. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[;,]/g, (c) => `\\${c}`);
const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** Zeilen dürfen höchstens 75 Bytes lang sein, die Fortsetzung beginnt mit einem Leerzeichen. */
function fold(line: string) {
  let out = "";
  let bytes = 0;
  for (const c of line) {
    const size = Buffer.byteLength(c);
    if (bytes + size > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    out += c;
    bytes += size;
  }
  return out;
}

/** Ein Termin als Kalenderdatei. Gleiche `uid` ersetzt im Kalender den alten Eintrag. */
export function icsEvent(e: { uid: string; start: Date; minutes: number; title: string; place: string; text: string; url: string; cancelled: boolean; now?: Date }) {
  const now = e.now ?? new Date();
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Transferborsa//DE", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${e.uid}`, `DTSTAMP:${utc(now)}`, `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
    `DTSTART:${utc(e.start)}`, `DTEND:${utc(new Date(e.start.getTime() + e.minutes * 60_000))}`,
    `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.place)}`, `DESCRIPTION:${esc(e.text)}`, `URL:${e.url}`,
    `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`, "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
