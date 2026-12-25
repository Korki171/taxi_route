import { icsEvent } from "@/lib/ics";
import { placeName } from "@/lib/places";
import { isCancelClosed } from "@/lib/cancellation";
import { appUrl } from "@/server/email";
import { AppError } from "@/server/errors";
import { getI18n } from "@/server/i18n";
import { bookingReference, getBookingConfirmation } from "@/server/services/confirmation";
import { getActor } from "@/server/web";

/** Fahrt als Kalendereintrag. Ohne Fahrgastdaten und Preis, weil Kalender oft geteilt werden. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { booking: b, request: r } = await getBookingConfirmation(await getActor(), id);
    const { t } = await getI18n();
    const ref = bookingReference(r.number);
    const from = t(placeName(r.pickupPlaceId));
    const url = appUrl(`/boerse/auftrag/${r.id}`);
    const body = icsEvent({
      uid: `${b.id}@transferborsa`,
      start: r.pickupAt,
      minutes: r.estimatedMinutes || 60,
      title: `${from} → ${t(placeName(r.dropoffPlaceId))} (${ref})`,
      place: [r.pickupAddress, from].filter(Boolean).join(", "),
      text: [t("{n} Pers.", { n: r.passengers }), r.flightNumber && `${t("Flug")} ${r.flightNumber}`, `${t("Ausführung")}: ${b.providerOrg.name}`, url].filter(Boolean).join("\n"),
      url,
      cancelled: isCancelClosed(b.status),
    });
    return new Response(body, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${ref}.ics"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof AppError) return new Response(e.message, { status: e.code === "UNAUTHENTICATED" ? 401 : 404 });
    throw e;
  }
}
