import type { Instrumentation } from "next";

// shortcut: gemerkt wird je Serverinstanz; bei vielen gleichen Mails auf rateLimit() (Datenbank) umstellen
const lastAlert = new Map<string, number>();

/**
 * Jeder unerwartete Serverfehler: eine JSON-Zeile ins Log und höchstens einmal pro Stunde und Stelle
 * eine E-Mail an ALERT_EMAIL (ohne Angabe: an die Plattformadmins). Die Mail nennt nur das Routenmuster,
 * weil echte Pfade geheime Links und Fehlertexte Kundendaten enthalten können.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const e = err as Error & { digest?: string };
  console.error(JSON.stringify({ level: "error", route: context.routePath, method: request.method, type: context.routeType, name: e.name, digest: e.digest, message: e.message, stack: e.stack }));
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const key = `${context.routePath}:${e.name}`;
  if (Date.now() - (lastAlert.get(key) ?? 0) < 3600_000) return;
  lastAlert.set(key, Date.now());
  try {
    const { sendAll } = await import("./server/email");
    let to = process.env.ALERT_EMAIL ? [process.env.ALERT_EMAIL] : [];
    if (!to.length) {
      const { db } = await import("./lib/db");
      to = (await db.user.findMany({ where: { isPlatformAdmin: true, status: "ACTIVE" }, select: { email: true } })).map((u) => u.email);
    }
    await sendAll(to.map((addr) => ({
      to: addr,
      subject: `Transferborsa: Fehler auf ${context.routePath}`,
      text: [`Stelle: ${request.method} ${context.routePath}`, `Art: ${e.name}`, `Fehlernummer: ${e.digest ?? "–"}`, `Zeit: ${new Date().toISOString()}`, "", "Einzelheiten stehen in Vercel unter Logs, Suche nach der Fehlernummer."].join("\n"),
    })));
  } catch (mailError) {
    console.error(mailError);
  }
};
