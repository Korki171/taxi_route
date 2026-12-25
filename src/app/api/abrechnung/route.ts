import { toLocalInput } from "@/lib/format";
import { placeName } from "@/lib/places";
import { AppError } from "@/server/errors";
import { getI18n } from "@/server/i18n";
import { csvLine, monthlyBilling } from "@/server/services/billing";
import { referenceOf } from "@/server/services/marketplace";
import { getActor } from "@/server/web";

/** Fahrten eines Monats als CSV für Excel oder die Buchhaltung. */
export async function GET(req: Request) {
  try {
    const b = await monthlyBilling(await getActor(), new URL(req.url).searchParams.get("monat") ?? undefined);
    const { t } = await getI18n();
    const euro = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
    const head = ["Auftrag", "Datum", "Uhrzeit", "Von", "Nach", "Unternehmen", "Übernommen oder abgegeben", "Fahrpreis", "Abgabe-Anteil", "Für den ausführenden Betrieb", "Ihre Referenz"].map((h) => t(h));
    const rows = b.partners.flatMap((p) => p.trips.map((x) => {
      const [date, time] = toLocalInput(x.pickupAt).split("T");
      return [referenceOf(x.number), date.split("-").reverse().join("."), time, t(placeName(x.pickupPlaceId)), t(placeName(x.dropoffPlaceId)), p.name, t(x.side === "taken" ? "übernommen" : "abgegeben"), euro(x.priceCents), euro(x.shareCents), euro(x.driverCents), x.reference ?? ""];
    }));
    // Das BOM sorgt dafür, dass Excel die Umlaute richtig liest
    return new Response("\uFEFF" + [head, ...rows].map(csvLine).join("\r\n") + "\r\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="transferborsa-${b.month}.csv"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof AppError) return new Response(e.message, { status: e.code === "UNAUTHENTICATED" ? 401 : 404 });
    throw e;
  }
}
