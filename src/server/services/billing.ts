import { db } from "@/lib/db";
import { fromLocalInput, toLocalInput } from "@/lib/format";
import { requirePermission, type Actor } from "../authz/context";
import { notFound } from "../errors";

/** Monat als „2026-12“ in Wiener Zeit; Ungültiges fällt auf den laufenden Monat zurück. */
export function billingMonth(input: string | undefined, now = new Date()) {
  const month = input && /^20\d{2}-(0[1-9]|1[0-2])$/.test(input) ? input : toLocalInput(now).slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const shift = (by: number) => new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
  return { month, prev: shift(-1), next: shift(1), from: fromLocalInput(`${month}-01T00:00`)!, to: fromLocalInput(`${shift(1)}-01T00:00`)! };
}

export type BillingTrip = {
  requestId: string;
  number: number;
  pickupAt: Date;
  pickupPlaceId: string;
  dropoffPlaceId: string;
  /** taken: selbst gefahren, handed: abgegeben */
  side: "taken" | "handed";
  priceCents: number;
  shareCents: number;
  /** Fahrpreis ohne Abgabe-Anteil: steht dem ausführenden Unternehmen zu */
  driverCents: number;
  /** Interne Referenz, nur bei eigenen Aufträgen */
  reference: string | null;
};

/**
 * Abgeschlossene Fahrten eines Monats mit anderen Unternehmen, je Partner. Nur eine Aufstellung:
 * wer beim Fahrgast kassiert hat, weiß die Plattform nicht, deshalb wird nichts verrechnet.
 */
export async function monthlyBilling(actor: Actor | null, monthInput?: string, now = new Date()) {
  requirePermission(actor, "org.read");
  if (actor.org.role === "DRIVER") throw notFound();
  const orgId = actor.org.id;
  const m = billingMonth(monthInput, now);
  const bookings = await db.booking.findMany({
    where: {
      status: "COMPLETED",
      OR: [{ providerOrgId: orgId, requesterOrgId: { not: orgId } }, { requesterOrgId: orgId, providerOrgId: { not: orgId } }],
      request: { pickupAt: { gte: m.from, lt: m.to } },
    },
    orderBy: { request: { pickupAt: "asc" } },
    select: {
      requesterOrgId: true, agreedPriceCents: true, handoffShareCents: true,
      requesterOrg: { select: { id: true, name: true } },
      providerOrg: { select: { id: true, name: true } },
      request: { select: { id: true, number: true, pickupAt: true, pickupPlaceId: true, dropoffPlaceId: true, clientReference: true } },
    },
  });

  const partners = new Map<string, { id: string; name: string; trips: BillingTrip[]; takenCents: number; handedCents: number }>();
  for (const b of bookings) {
    const handed = b.requesterOrgId === orgId;
    const org = handed ? b.providerOrg : b.requesterOrg;
    const p = partners.get(org.id) ?? { ...org, trips: [], takenCents: 0, handedCents: 0 };
    const driverCents = b.agreedPriceCents - b.handoffShareCents;
    const { id, clientReference, ...ride } = b.request;
    p.trips.push({ requestId: id, ...ride, side: handed ? "handed" : "taken", priceCents: b.agreedPriceCents, shareCents: b.handoffShareCents, driverCents, reference: handed ? clientReference : null });
    if (handed) p.handedCents += driverCents;
    else p.takenCents += driverCents;
    partners.set(org.id, p);
  }
  const list = [...partners.values()].sort((a, b) => a.name.localeCompare(b.name, "de"));
  return {
    ...m,
    partners: list,
    trips: bookings.length,
    takenCents: list.reduce((n, p) => n + p.takenCents, 0),
    handedCents: list.reduce((n, p) => n + p.handedCents, 0),
  };
}

/** Eine CSV-Zeile für Excel (deutsch). Texte, die mit einem Formelzeichen beginnen, werden entschärft. */
export function csvLine(cells: string[]) {
  return cells.map((c) => {
    const safe = /^[=+\-@\t\r]/.test(c) ? `'${c}` : c;
    return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  }).join(";");
}
