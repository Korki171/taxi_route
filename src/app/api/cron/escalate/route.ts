import { NextResponse } from "next/server";
import { AppError } from "@/server/errors";
import { rateLimit } from "@/server/rate-limit";
import { escalateDueRequests } from "@/server/services/partners";
import { deleteOldNotifications } from "@/server/services/inbox";
import { sendExpiryNotices } from "@/server/services/verification-rules";

export const dynamic = "force-dynamic";

/**
 * Gibt Aufträge, deren Frist ohne Übernahme abgelaufen ist, an die nächste Stufe weiter und
 * benachrichtigt den neuen Kreis. Aufgerufen alle 5 Minuten von GitHub Actions
 * (.github/workflows/weitergabe.yml), täglich vom Vercel-Cron und zusätzlich beim Öffnen der Börse.
 *
 * Der Aufruf ändert nur, was ohnehin fällig ist, und ist wiederholbar. Gegen Dauerschleifen von Fremden
 * verlangt er das Geheimnis CRON_SECRET, sobald es gesetzt ist; ohne läuft er höchstens dreimal in 5 Minuten.
 * Vercel-Cron schickt es von selbst mit; GitHub Actions liest es aus dem Repository-Secret CRON_SECRET.
 */
async function run(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Nicht erlaubt." }, { status: 401 });
  }
  if (!secret) {
    const free = await rateLimit("cron:escalate", 3, 5).then(() => true, (e) => { if (e instanceof AppError) return false; throw e; });
    if (!free) return NextResponse.json({ skipped: true }, { headers: { "Cache-Control": "no-store" } });
  }
  const escalated = await escalateDueRequests();
  // Ablaufwarnungen für Nachweise (jede Stufe geht nur einmal raus)
  const expiryNotices = await sendExpiryNotices().catch(() => 0);
  await deleteOldNotifications().catch(() => 0);
  return NextResponse.json({ escalated, expiryNotices }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = run;
export const POST = run;
