import type { Prisma, TransferStatus, VehicleCategory } from "@prisma/client";
import { Prisma as P } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { isCancelClosed, noShowAllowedFrom } from "@/lib/cancellation";
import { addDays, toLocalInput } from "@/lib/format";
import { MAX_HANDOFF_SHARE_PERCENT, splitHandoff } from "@/lib/handoff";
import { estimateMinutes, getPlace, haversineKm, isPlaceId, PLACES, type Place } from "@/lib/places";
import { actorCan, requirePermission, type Actor, type OrgActor } from "../authz/context";
import { conflict, forbidden, invalid, notFound } from "../errors";
import { parse } from "../validation";
import { returnBooking } from "./booking-extras";
import { requireBookingSide } from "../authz/context";
import { categoryFits } from "./matching";
import {
  notificationFailed,
  notifyBooked,
  notifyBookingStatus,
  notifyInvited,
  notifyNewRequest,
  notifyQuoteSubmitted,
  notifyRequestCancelled,
  notifyRequestUpdated,
} from "../notifications";
import { transferEvent } from "./transfer-events";
import { VISIBLE_TO } from "./visibility";

/** Höchstzahl gezielt angefragter Unternehmen je Auftrag */
export const MAX_INVITATIONS = 20;

// ---------------------------------------------------------------------------
// Validierung
// ---------------------------------------------------------------------------

const rideKind = z.enum(["AIRPORT", "EXCURSION", "EVENT", "CELEBRATION", "SCHOOL", "OTHER"]);
const vehicleCategory = z.enum(["SEDAN", "ESTATE", "MINIVAN", "VAN", "MINIBUS", "BUS", "LUXURY", "WHEELCHAIR"]);
const optText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
const optInt = (max: number) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0).max(max).optional());
const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional());

export const transferRequestSchema = z
  .object({
    /** Art der Fahrt (Standard: Flughafen/Bahnhof) */
    kind: z.preprocess((v) => (v === "" || v == null ? "AIRPORT" : v), rideKind),
    pickupPlaceId: z.string().refine(isPlaceId, "Unbekannter Abholort"),
    dropoffPlaceId: z.string().refine(isPlaceId, "Unbekannter Zielort"),
    pickupAddress: optText(200),
    dropoffAddress: optText(200),
    pickupAt: z.coerce.date(),
    pickupWindowMinutes: optInt(240).transform((v) => v ?? 0),
    passengers: z.coerce.number().int().min(1).max(60),
    luggage: optInt(80).transform((v) => v ?? 0),
    skiEquipment: optInt(60).transform((v) => v ?? 0),
    specialLuggage: optText(200),
    vehicleCategory: z.preprocess((v) => (v === "" ? undefined : v), vehicleCategory.optional()),
    childSeats: optInt(10).transform((v) => v ?? 0),
    requirements: optText(500),
    flightNumber: optText(12),
    flightArrivalAt: optDate,
    pickupNotes: optText(500),
    priceMode: z.enum(["FIXED", "NEGOTIABLE"]),
    priceCents: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(100).max(10_000_00).optional()),
    /** Anteil vom Fahrpreis, den der Abgeber behält (0 bis MAX_HANDOFF_SHARE_PERCENT) */
    handoffSharePercent: z.preprocess(
      (v) => (v === "" || v == null ? 0 : v),
      z.coerce.number().int("Anteil bitte in ganzen Prozent angeben").min(0).max(MAX_HANDOFF_SHARE_PERCENT, "Der Anteil darf höchstens 15 % betragen"),
    ),
    quoteDeadline: optDate,
    bookingTerms: optText(1000),
    cancellationTerms: optText(1000),
    clientReference: optText(60),
    passengerName: optText(120),
    passengerPhone: optText(40),
    visibility: z.preprocess((v) => (v === "" || v == null ? "MARKET" : v), z.enum(["MARKET", "INVITED"])),
    /** Startstufe: OWN eigener Betrieb, PARTNERS eigene Partner, MARKET gesamte Börse (Standard) */
    audience: z.preprocess((v) => (v === "" || v == null ? "MARKET" : v), z.enum(["OWN", "PARTNERS", "MARKET"])),
    /** Minuten bis zur automatischen Weitergabe an die nächste Stufe (leer = nie) */
    escalateAfterMinutes: z.preprocess((v) => (v === "" || v == null || v === "0" ? undefined : v), z.coerce.number().int().min(5).max(24 * 60).optional()),
    /** Gezielt angefragte Beförderungsunternehmen (bei INVITED Pflicht, bei MARKET zusätzlich benachrichtigt) */
    invitedOrgIds: z.preprocess((v) => (v == null ? [] : Array.isArray(v) ? v : [v]), z.array(z.string().min(1).max(40)).max(MAX_INVITATIONS)),
  })
  .refine((d) => d.pickupPlaceId !== d.dropoffPlaceId, { message: "Abhol- und Zielort müssen sich unterscheiden", path: ["dropoffPlaceId"] })
  .refine((d) => d.priceMode !== "FIXED" || d.priceCents != null, { message: "Für einen Festpreis bitte einen Betrag angeben", path: ["priceCents"] })
  .refine((d) => !d.quoteDeadline || d.quoteDeadline < d.pickupAt, { message: "Die Angebotsfrist muss vor der Abholung liegen", path: ["quoteDeadline"] })
  .refine((d) => d.visibility !== "INVITED" || d.invitedOrgIds.length > 0, { message: "Bitte mindestens ein Unternehmen auswählen", path: ["invitedOrgIds"] });

const quoteSchema = z.object({
  amountCents: z.coerce.number().int().min(100).max(10_000_00),
  vehicleCategory,
  message: optText(500),
  validUntil: optDate,
});

// ---------------------------------------------------------------------------
// Sichtbarkeit
// ---------------------------------------------------------------------------

/** Was eine fremde Organisation in der Börse sieht: keine Adressen, Fahrgastdaten oder Kundenreferenzen. */
const marketSelect = {
  id: true,
  number: true,
  status: true,
  kind: true,
  pickupPlaceId: true,
  dropoffPlaceId: true,
  pickupAt: true,
  pickupWindowMinutes: true,
  estimatedMinutes: true,
  passengers: true,
  luggage: true,
  skiEquipment: true,
  specialLuggage: true,
  vehicleCategory: true,
  childSeats: true,
  requirements: true,
  flightNumber: true,
  flightArrivalAt: true,
  priceMode: true,
  priceCents: true,
  handoffSharePercent: true,
  currency: true,
  quoteDeadline: true,
  bookingTerms: true,
  cancellationTerms: true,
  visibility: true,
  audience: true,
  createdAt: true,
  requesterOrg: { select: { id: true, name: true, city: true, type: true } },
} satisfies Prisma.TransferRequestSelect;

export type MarketRequest = Prisma.TransferRequestGetPayload<{ select: typeof marketSelect }>;

export function referenceOf(number: number) {
  return `TR-${String(number).padStart(6, "0")}`;
}

/** Nur Organisationen mit verifizierter Beförderungsfunktion dürfen Aufträge sehen und annehmen. */
function requireMarketAccess(actor: Actor | null): asserts actor is OrgActor {
  requirePermission(actor, "jobs.accept");
}

const OPEN_FOR_MARKET = (now: Date): Prisma.TransferRequestWhereInput => ({
  status: "OPEN",
  pickupAt: { gt: now },
  OR: [{ quoteDeadline: null }, { quoteDeadline: { gt: now } }],
});


/** Prüft, dass alle Einzuladenden aktive, verifizierte Beförderungsunternehmen sind (nicht die eigene Organisation). */
async function checkInvitees(actor: OrgActor, orgIds: string[]) {
  const ids = [...new Set(orgIds)].filter((id) => id !== actor.org.id);
  if (ids.length === 0) return [];
  const ok = await db.organization.findMany({
    where: { id: { in: ids }, status: "ACTIVE", capabilities: { some: { capability: "TRANSPORT_PROVIDER", status: "VERIFIED" } } },
    select: { id: true },
  });
  if (ok.length !== ids.length) throw invalid("Mindestens ein ausgewähltes Unternehmen ist nicht freigeschaltet.");
  return ids;
}

type Tx = Prisma.TransactionClient;

/** Markiert die Einladung eines Anbieters als beantwortet (Angebot oder Übernahme). */
async function markInvitationResponded(tx: Tx, requestId: string, providerOrgId: string) {
  await tx.quoteInvitation.updateMany({
    where: { requestId, providerOrgId, status: "PENDING" },
    data: { status: "RESPONDED", respondedAt: new Date() },
  });
}

// ---------------------------------------------------------------------------
// Aufträge einstellen
// ---------------------------------------------------------------------------

/** Felder, die der Auftraggeber beim Einstellen und Bearbeiten setzt; leere Angaben werden zu null. */
function requestFields(d: z.infer<typeof transferRequestSchema>) {
  return {
    kind: d.kind,
    pickupPlaceId: d.pickupPlaceId,
    dropoffPlaceId: d.dropoffPlaceId,
    pickupAddress: d.pickupAddress ?? null,
    dropoffAddress: d.dropoffAddress ?? null,
    pickupAt: d.pickupAt,
    pickupWindowMinutes: d.pickupWindowMinutes,
    estimatedMinutes: estimateMinutes(d.pickupPlaceId, d.dropoffPlaceId),
    passengers: d.passengers,
    luggage: d.luggage,
    skiEquipment: d.skiEquipment,
    specialLuggage: d.specialLuggage ?? null,
    vehicleCategory: d.vehicleCategory ?? null,
    childSeats: d.childSeats,
    requirements: d.requirements ?? null,
    flightNumber: d.flightNumber ?? null,
    flightArrivalAt: d.flightArrivalAt ?? null,
    pickupNotes: d.pickupNotes ?? null,
    priceMode: d.priceMode,
    priceCents: d.priceCents ?? null,
    handoffSharePercent: d.handoffSharePercent,
    quoteDeadline: d.quoteDeadline ?? null,
    bookingTerms: d.bookingTerms ?? null,
    cancellationTerms: d.cancellationTerms ?? null,
    clientReference: d.clientReference ?? null,
  };
}

/** Höchstzahl Fahrten einer Serie */
export const MAX_SERIES = 20;
const seriesSchema = z.object({
  repeat: z.preprocess((v) => (v === "" || v == null ? "ONCE" : v), z.enum(["ONCE", "DAILY", "WEEKDAYS", "WEEKLY"])),
  repeatCount: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(2, "Eine Serie hat 2 bis 20 Fahrten.").max(MAX_SERIES, "Eine Serie hat 2 bis 20 Fahrten.").optional()),
});

/** Abstand jeder Fahrt zur ersten in Tagen. Montag bis Freitag überspringt nur Wochenenden, der erste Termin gilt immer. */
export function seriesOffsets(first: Date, repeat: z.infer<typeof seriesSchema>["repeat"], count: number) {
  if (repeat === "ONCE") return [0];
  const days = [0];
  for (let n = 1; days.length < count; n++) {
    if (repeat === "WEEKLY" && n % 7 !== 0) continue;
    if (repeat === "WEEKDAYS" && [0, 6].includes(new Date(`${toLocalInput(addDays(first, n)).slice(0, 10)}T00:00:00Z`).getUTCDay())) continue;
    days.push(n);
  }
  return days;
}

export async function createTransferRequest(actor: Actor | null, input: unknown, orderLinkId?: string) {
  return (await createTransferSeries(actor, input, orderLinkId))[0];
}

/** Auftrag einstellen, auf Wunsch als Serie: jede Fahrt ist danach ein eigener Auftrag. Alle oder keine werden angelegt. */
export async function createTransferSeries(actor: Actor | null, input: unknown, orderLinkId?: string) {
  requirePermission(actor, "transfers.request");
  const d = parse(transferRequestSchema, input);
  const series = parse(seriesSchema, input);
  if (series.repeat !== "ONCE" && !series.repeatCount) throw invalid("Eine Serie hat 2 bis 20 Fahrten.");
  if (d.pickupAt <= new Date()) throw invalid("Die Abholzeit liegt in der Vergangenheit.");
  const invitees = await checkInvitees(actor, d.invitedOrgIds);
  if (d.visibility === "INVITED" && invitees.length === 0) throw invalid("Bitte mindestens ein Unternehmen auswählen");
  // Stufen gelten nur für Börsenaufträge. Ohne Partner entfällt Stufe 2.
  let audience = d.visibility === "INVITED" ? "MARKET" : d.audience;
  if (audience === "PARTNERS" && (await db.partnerLink.count({ where: { orgId: actor.org.id } })) === 0) {
    throw invalid("Sie haben noch keine Partner. Bitte unter „Unternehmen“ Partner hinzufügen.");
  }

  const create = async (tx: Tx, days: number) => {
    const req = await tx.transferRequest.create({
      data: {
        requesterOrgId: actor.org.id,
        createdById: actor.userId,
        orderLinkId,
        ...requestFields(d),
        pickupAt: addDays(d.pickupAt, days),
        flightArrivalAt: d.flightArrivalAt ? addDays(d.flightArrivalAt, days) : null,
        quoteDeadline: d.quoteDeadline ? addDays(d.quoteDeadline, days) : null,
        visibility: d.visibility,
        audience,
        escalateAfterMinutes: audience === "MARKET" ? null : (d.escalateAfterMinutes ?? null),
        invitations: invitees.length
          ? { create: invitees.map((providerOrgId) => ({ providerOrgId, invitedById: actor.userId })) }
          : undefined,
        passengersContact: d.passengerName ? { create: { name: d.passengerName, phone: d.passengerPhone } } : undefined,
      },
    });
    await transferEvent(tx, req.id, "request.created", { userId: actor.userId, orgId: actor.org.id }, {
      priceMode: d.priceMode,
      priceCents: d.priceCents ?? null,
      handoffSharePercent: d.handoffSharePercent,
      visibility: d.visibility,
      audience,
    });
    if (invitees.length) {
      await transferEvent(tx, req.id, "request.invited", { userId: actor.userId, orgId: actor.org.id }, { orgIds: invitees, count: invitees.length });
    }
    return req;
  };
  const offsets = seriesOffsets(d.pickupAt, series.repeat, series.repeatCount ?? 1);
  const created = await db.$transaction(async (tx) => {
    const all = [];
    for (const days of offsets) all.push(await create(tx, days));
    return all;
  }, { timeout: 30_000 });
  // Eine Mitteilung für die ganze Serie, nicht eine je Fahrt
  await notifyNewRequest(created[0].id, [], created.length).catch(notificationFailed);
  return created;
}

/**
 * Eigener Auftrag als Vorlage für einen neuen, auf Wunsch in Gegenrichtung. Zeiten, Fahrgast und Referenz
 * gehören zur alten Fahrt und bleiben weg, ebenso der Flug und die Abholhinweise bei der Rückfahrt.
 */
export async function requestTemplate(actor: Actor | null, requestId: string, back = false) {
  requirePermission(actor, "transfers.request");
  const r = await db.transferRequest.findFirst({
    where: { id: requestId, requesterOrgId: actor.org.id },
    select: {
      kind: true, pickupPlaceId: true, dropoffPlaceId: true, pickupAddress: true, dropoffAddress: true, pickupWindowMinutes: true,
      passengers: true, luggage: true, skiEquipment: true, specialLuggage: true, vehicleCategory: true, childSeats: true, requirements: true,
      flightNumber: true, pickupNotes: true, priceMode: true, priceCents: true, handoffSharePercent: true, bookingTerms: true, cancellationTerms: true,
    },
  });
  if (!r || !back) return r;
  return { ...r, pickupPlaceId: r.dropoffPlaceId, dropoffPlaceId: r.pickupPlaceId, pickupAddress: r.dropoffAddress, dropoffAddress: r.pickupAddress, flightNumber: null, pickupNotes: null };
}

/** Sieht kein Anbieter vor der Vergabe oder ändert die Leistung nicht: abgegebene Angebote bleiben gültig. */
const QUOTES_KEEP = new Set(["pickupAddress", "dropoffAddress", "pickupNotes", "quoteDeadline", "passenger"]);
const CHANGED_BY_REQUESTER = "Der Auftrag wurde inzwischen geändert. Bitte prüfen Sie die Angaben noch einmal.";

/**
 * Offenen eigenen Auftrag bearbeiten. Ändert sich etwas, das Anbieter sehen, verfallen abgegebene Angebote:
 * sie galten für die alten Angaben. Wer den Auftrag sieht, bleibt gleich (dafür gibt es eigene Funktionen).
 */
export async function updateTransferRequest(actor: Actor | null, requestId: string, input: Record<string, unknown>, revision?: number) {
  requirePermission(actor, "transfers.request");
  const d = parse(transferRequestSchema, { ...input, visibility: "MARKET", audience: "MARKET", invitedOrgIds: [] });
  if (d.pickupAt <= new Date()) throw invalid("Die Abholzeit liegt in der Vergangenheit.");
  const old = await db.transferRequest.findFirst({
    where: { id: requestId, requesterOrgId: actor.org.id, status: "OPEN" },
    include: { passengersContact: true },
  });
  if (!old) throw notFound("Auftrag nicht gefunden oder bereits vergeben.");
  if (revision !== undefined && revision !== old.revision) throw conflict(CHANGED_BY_REQUESTER);

  const next = requestFields(d);
  // Auf Minuten genau: das Formular kennt keine Sekunden, reines Speichern darf keine Angebote verfallen lassen
  const plain = (v: unknown) => (v instanceof Date ? Math.floor(v.getTime() / 60_000) : v);
  const changed: string[] = (Object.keys(next) as (keyof typeof next)[]).filter((k) => plain(next[k]) !== plain(old[k]));
  const contact = old.passengersContact[0];
  if ((d.passengerName ?? null) !== (contact?.name ?? null) || (d.passengerName && (d.passengerPhone ?? null) !== (contact?.phone ?? null))) changed.push("passenger");
  if (changed.length === 0) return { changed, droppedQuotes: 0 };
  // Interne Referenz und berechnete Fahrzeit gehören nicht in den Verlauf, den auch das ausführende Unternehmen sieht
  const shown = changed.filter((k) => k !== "clientReference" && k !== "estimatedMinutes");

  const dropped = await db.$transaction(async (tx) => {
    const res = await tx.transferRequest.updateMany({
      where: { id: requestId, status: "OPEN", revision: old.revision },
      data: { ...next, revision: { increment: 1 } },
    });
    if (res.count !== 1) throw conflict("Der Auftrag wurde soeben vergeben oder geändert.");
    if (changed.includes("passenger")) {
      await tx.passengerContact.deleteMany({ where: { requestId } });
      if (d.passengerName) await tx.passengerContact.create({ data: { requestId, name: d.passengerName, phone: d.passengerPhone } });
    }
    let quotes: { id: string }[] = [];
    if (shown.some((k) => !QUOTES_KEEP.has(k))) {
      quotes = await tx.quote.findMany({ where: { requestId, status: "SUBMITTED" }, select: { id: true } });
      await tx.quote.updateMany({ where: { id: { in: quotes.map((q) => q.id) } }, data: { status: "WITHDRAWN" } });
    }
    if (shown.length) await transferEvent(tx, requestId, "request.updated", { userId: actor.userId, orgId: actor.org.id }, { changed: shown, droppedQuotes: quotes.length });
    return quotes.map((q) => q.id);
  });
  if (dropped.length) await notifyRequestUpdated(dropped).catch(notificationFailed);
  return { changed: shown, droppedQuotes: dropped.length };
}

/** Börsenauftrag für das eigene Unternehmen merken oder die Merkung entfernen. */
export async function setRequestSaved(actor: Actor | null, requestId: string, saved: boolean) {
  requireMarketAccess(actor);
  const key = { orgId: actor.org.id, requestId };
  if (!saved) {
    await db.savedRequest.deleteMany({ where: key });
    return;
  }
  const visible = await db.transferRequest.count({ where: { AND: [{ id: requestId, status: "OPEN", requesterOrgId: { not: actor.org.id } }, VISIBLE_TO(actor.org.id)] } });
  if (!visible) throw notFound("Auftrag nicht mehr verfügbar.");
  await db.savedRequest.upsert({ where: { orgId_requestId: key }, create: key, update: {} });
}

/** Weitere Unternehmen gezielt um ein Angebot bitten (nur offene, eigene Aufträge). */
export async function inviteProviders(actor: Actor | null, requestId: string, orgIds: string[]) {
  requirePermission(actor, "transfers.request");
  const req = await db.transferRequest.findFirst({
    where: { id: requestId, requesterOrgId: actor.org.id, status: "OPEN" },
    include: { invitations: { select: { providerOrgId: true } } },
  });
  if (!req) throw notFound("Auftrag nicht gefunden oder bereits vergeben.");
  const already = new Set(req.invitations.map((i) => i.providerOrgId));
  const fresh = (await checkInvitees(actor, orgIds)).filter((id) => !already.has(id));
  if (fresh.length === 0) throw invalid("Bitte mindestens ein weiteres Unternehmen auswählen.");
  if (already.size + fresh.length > MAX_INVITATIONS) throw invalid("Höchstens 20 Unternehmen je Auftrag anfragen.");
  await db.$transaction(async (tx) => {
    await tx.quoteInvitation.createMany({ data: fresh.map((providerOrgId) => ({ requestId, providerOrgId, invitedById: actor.userId })) });
    await transferEvent(tx, requestId, "request.invited", { userId: actor.userId, orgId: actor.org.id }, { orgIds: fresh, count: fresh.length });
  });
  await notifyInvited(requestId, fresh).catch(notificationFailed);
  return fresh.length;
}

/** Gezielte Anfrage für alle geprüften Unternehmen in der Börse freigeben. */
export async function openRequestToMarket(actor: Actor | null, requestId: string) {
  requirePermission(actor, "transfers.request");
  await db.$transaction(async (tx) => {
    const res = await tx.transferRequest.updateMany({
      where: { id: requestId, requesterOrgId: actor.org.id, status: "OPEN", visibility: "INVITED" },
      data: { visibility: "MARKET" },
    });
    if (res.count === 0) throw notFound("Auftrag nicht gefunden oder bereits in der Börse.");
    await transferEvent(tx, requestId, "request.opened_to_market", { userId: actor.userId, orgId: actor.org.id });
  });
  await notifyNewRequest(requestId).catch(notificationFailed);
}

/** Eingeladenes Unternehmen lehnt die Anfrage ab; der Auftraggeber sieht das sofort. */
export async function declineInvitation(actor: Actor | null, requestId: string, note?: string) {
  requireMarketAccess(actor);
  const n = note?.trim().slice(0, 300) || null;
  await db.$transaction(async (tx) => {
    const res = await tx.quoteInvitation.updateMany({
      where: { requestId, providerOrgId: actor.org.id, status: "PENDING", request: { status: "OPEN" } },
      data: { status: "DECLINED", respondedAt: new Date(), declineNote: n },
    });
    if (res.count === 0) throw notFound("Anfrage nicht gefunden oder bereits beantwortet.");
    await transferEvent(tx, requestId, "invitation.declined", { userId: actor.userId, orgId: actor.org.id }, n ? { note: n } : undefined);
  });
}

/** Offene Direktanfragen an das eigene Unternehmen. */
export async function listInvitations(actor: Actor | null) {
  requireMarketAccess(actor);
  const now = new Date();
  return db.quoteInvitation.findMany({
    where: { providerOrgId: actor.org.id, status: "PENDING", request: { ...OPEN_FOR_MARKET(now), requesterOrg: { status: "ACTIVE" } } },
    orderBy: { request: { pickupAt: "asc" } },
    take: 100,
    include: { request: { select: { ...marketSelect, quotes: { where: { providerOrgId: actor.org.id }, select: { id: true, status: true, amountCents: true } } } } },
  });
}

/**
 * Geprüfte Beförderungsunternehmen, die ein Auftraggeber gezielt anfragen kann. Bisherige Partner
 * (mit Buchungen für die eigene Organisation) stehen oben.
 */
export async function listProviderDirectory(actor: Actor | null) {
  requirePermission(actor, "transfers.request");
  const [orgs, history] = await Promise.all([
    db.organization.findMany({
      where: { id: { not: actor.org.id }, status: "ACTIVE", capabilities: { some: { capability: "TRANSPORT_PROVIDER", status: "VERIFIED" } } },
      select: { id: true, name: true, city: true, country: true, transportProfile: { select: { vehicleCategories: true, fleetSize: true, declaredRegions: true } }, locations: { select: { placeId: true } } },
      orderBy: { name: "asc" },
      take: 300,
    }),
    db.booking.groupBy({
      by: ["providerOrgId"],
      where: { requesterOrgId: actor.org.id, status: { in: ["CONFIRMED", "IN_PROGRESS", "COMPLETED"] } },
      _count: { _all: true },
    }),
  ]);
  const trips = new Map(history.map((h) => [h.providerOrgId, h._count._all]));
  return orgs
    .map((o) => ({ ...o, trips: trips.get(o.id) ?? 0 }))
    .sort((a, b) => b.trips - a.trips || a.name.localeCompare(b.name));
}

export async function cancelTransferRequest(actor: Actor | null, requestId: string) {
  requirePermission(actor, "transfers.request");
  await db.$transaction(async (tx) => {
    const res = await tx.transferRequest.updateMany({
      where: { id: requestId, requesterOrgId: actor.org.id, status: "OPEN" },
      data: { status: "CANCELLED" },
    });
    if (res.count === 0) throw notFound("Auftrag nicht gefunden oder bereits vergeben.");
    await tx.quote.updateMany({ where: { requestId, status: "SUBMITTED" }, data: { status: "REJECTED" } });
    await transferEvent(tx, requestId, "request.cancelled", { userId: actor.userId, orgId: actor.org.id });
  });
  await notifyRequestCancelled(requestId).catch(notificationFailed);
}

// ---------------------------------------------------------------------------
// Börse: Suche und Filter
// ---------------------------------------------------------------------------

export const boardFilterSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  /** Umkreis in km um den Ort „Von“: Aufträge mit Abholung in diesem Umkreis */
  radiusKm: optInt(500),
  /** Nur Aufträge mit Abholung im Umkreis der eigenen Standorte */
  nearMe: z.preprocess((v) => v === "1" || v === true, z.boolean()).optional(),
  fromRegion: z.string().optional(),
  toRegion: z.string().optional(),
  country: z.string().optional(),
  dateFrom: optDate,
  dateTo: optDate,
  vehicleCategory: z.preprocess((v) => (v === "" ? undefined : v), vehicleCategory.optional()),
  minPassengers: optInt(60),
  maxPassengers: optInt(60),
  maxPrice: optInt(10_000_00),
  minPrice: optInt(10_000_00),
  priceMode: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["FIXED", "NEGOTIABLE"]).optional()),
  kind: z.preprocess((v) => (v === "" ? undefined : v), rideKind.optional()),
  newOnly: z.preprocess((v) => v === "1" || v === true, z.boolean()).optional(),
  /** Nur gemerkte Aufträge */
  saved: z.preprocess((v) => v === "1" || v === true, z.boolean()).optional(),
  /** Unbekannte Werte aus der Adresszeile fallen auf die Abholzeit zurück */
  sort: z.enum(["pickup", "newest", "price_desc", "price_asc"]).catch("pickup"),
});
export type BoardFilter = z.infer<typeof boardFilterSchema>;

/** Umkreis um die eigenen Standorte für „In meiner Nähe“ */
export const NEAR_ME_KM = 50;

const BOARD_ORDER: Record<BoardFilter["sort"], Prisma.TransferRequestOrderByWithRelationInput[]> = {
  pickup: [{ pickupAt: "asc" }],
  newest: [{ createdAt: "desc" }],
  // Aufträge ohne Richtpreis stehen immer am Ende
  price_desc: [{ priceCents: { sort: "desc", nulls: "last" } }, { pickupAt: "asc" }],
  price_asc: [{ priceCents: { sort: "asc", nulls: "last" } }, { pickupAt: "asc" }],
};

const PLACE_IDS_IN = (pred: (p: Place) => boolean) => PLACES.filter(pred).map((p) => p.id);

/** Offene Aufträge anderer Organisationen. Filter laufen in der Datenbank. */
export async function searchBoard(actor: Actor | null, rawFilter: unknown = {}) {
  requireMarketAccess(actor);
  const f = parse(boardFilterSchema, rawFilter);
  const now = new Date();
  const and: Prisma.TransferRequestWhereInput[] = [OPEN_FOR_MARKET(now), VISIBLE_TO(actor.org.id), { requesterOrgId: { not: actor.org.id } }];

  const center = f.from && f.radiusKm ? getPlace(f.from) : undefined;
  if (center) and.push({ pickupPlaceId: { in: PLACE_IDS_IN((p) => haversineKm(center, p) <= f.radiusKm!) } });
  else if (f.from) and.push({ pickupPlaceId: f.from });
  if (f.to) and.push({ dropoffPlaceId: f.to });
  if (f.nearMe) {
    const own = (await db.orgLocation.findMany({ where: { organizationId: actor.org.id }, select: { placeId: true } })).flatMap((l) => getPlace(l.placeId) ?? []);
    if (own.length) and.push({ pickupPlaceId: { in: PLACE_IDS_IN((p) => own.some((o) => haversineKm(o, p) <= NEAR_ME_KM)) } });
  }
  if (f.fromRegion) and.push({ pickupPlaceId: { in: PLACE_IDS_IN((p) => p.region === f.fromRegion) } });
  if (f.toRegion) and.push({ dropoffPlaceId: { in: PLACE_IDS_IN((p) => p.region === f.toRegion) } });
  if (f.country) {
    const ids = PLACE_IDS_IN((p) => p.country === f.country);
    and.push({ OR: [{ pickupPlaceId: { in: ids } }, { dropoffPlaceId: { in: ids } }] });
  }
  if (f.dateFrom) and.push({ pickupAt: { gte: f.dateFrom } });
  if (f.dateTo) and.push({ pickupAt: { lte: new Date(f.dateTo.getTime() + 24 * 3600_000 - 1) } });
  if (f.vehicleCategory) {
    // Filter = eigenes Fahrzeug: alle Aufträge, die damit gefahren werden können
    const fits = vehicleCategory.options.filter((wanted) => categoryFits(f.vehicleCategory!, wanted));
    and.push({ OR: [{ vehicleCategory: { in: fits } }, { vehicleCategory: null }] });
  }
  if (f.minPassengers != null) and.push({ passengers: { gte: f.minPassengers } });
  if (f.maxPassengers != null) and.push({ passengers: { lte: f.maxPassengers } });
  if (f.minPrice != null) and.push({ priceCents: { gte: f.minPrice } });
  if (f.maxPrice != null) and.push({ priceCents: { lte: f.maxPrice } });
  if (f.priceMode) and.push({ priceMode: f.priceMode });
  if (f.kind) and.push({ kind: f.kind });
  if (f.newOnly) and.push({ createdAt: { gte: new Date(now.getTime() - 24 * 3600_000) } });

  if (f.saved) and.push({ savedBy: { some: { orgId: actor.org.id } } });

  const rows = await db.transferRequest.findMany({
    where: {
      AND: and,
      // Nur Aufträge aktiver Auftraggeber
      requesterOrg: { status: "ACTIVE" },
    },
    orderBy: BOARD_ORDER[f.sort],
    take: 200,
    select: {
      ...marketSelect,
      savedBy: { where: { orgId: actor.org.id }, select: { orgId: true } },
      quotes: { where: { providerOrgId: actor.org.id }, select: { id: true, status: true, amountCents: true } },
      invitations: { where: { providerOrgId: actor.org.id }, select: { status: true } },
    },
  });
  return rows;
}

// ---------------------------------------------------------------------------
// Detailansicht mit rollenabhängiger Sichtbarkeit
// ---------------------------------------------------------------------------

export type RequestRole = "requester" | "provider" | "market";

export async function getTransferRequest(actor: Actor | null, requestId: string) {
  requirePermission(actor, "org.read");
  // Fahrer arbeiten in der Fahrer-Ansicht und sehen keine Preise, Angebote oder Verläufe.
  if (actor.org.role === "DRIVER") throw notFound();
  const req = await db.transferRequest.findUnique({
    where: { id: requestId },
    include: {
      orderLink: { select: { label: true } },
      requesterOrg: { select: { id: true, name: true, city: true, type: true, email: true, phone: true } },
      booking: { include: { providerOrg: { select: { id: true, name: true, city: true, email: true, phone: true } }, vehicle: true, driver: { select: { name: true } } } },
    },
  });
  if (!req) throw notFound();

  let role: RequestRole;
  if (req.requesterOrgId === actor.org.id) role = "requester";
  else if (req.booking?.providerOrgId === actor.org.id) role = "provider";
  else if (
    req.status === "OPEN" &&
    actorCan(actor, "jobs.accept") &&
    (await db.transferRequest.count({ where: { id: req.id, ...VISIBLE_TO(actor.org.id) } })) === 1
  ) role = "market";
  // Vergebene oder fremde Aufträge ohne Beteiligung: so tun, als gäbe es sie nicht.
  else throw notFound();

  const involved = role !== "market";
  const [contacts, quotes, events, invitations, saved] = await Promise.all([
    involved ? db.passengerContact.findMany({ where: { requestId } }) : Promise.resolve([]),
    db.quote.findMany({
      where: role === "requester" ? { requestId } : { requestId, providerOrgId: actor.org.id },
      orderBy: [{ status: "asc" }, { amountCents: "asc" }],
      include: {
        providerOrg: {
          select: { id: true, name: true, city: true, transportProfile: { select: { vehicleCategories: true, fleetSize: true } } },
        },
      },
    }),
    involved ? db.transferEvent.findMany({ where: { requestId }, orderBy: { createdAt: "asc" } }) : Promise.resolve([]),
    // Der Auftraggeber sieht alle Einladungen, ein Anbieter nur die eigene.
    db.quoteInvitation.findMany({
      where: role === "requester" ? { requestId } : { requestId, providerOrgId: actor.org.id },
      orderBy: { createdAt: "asc" },
      include: { providerOrg: { select: { id: true, name: true, city: true } } },
    }),
    role === "market" ? db.savedRequest.count({ where: { requestId, orgId: actor.org.id } }) : 0,
  ]);

  // Das ausführende Unternehmen sieht nicht, wer sonst mit welchem Preis angeboten hat.
  const visibleEvents =
    role === "provider"
      ? events.filter((e) => !(e.type.startsWith("quote.") || e.type.startsWith("invitation.") || e.type === "request.invited") || e.type === "quote.accepted" || e.actorOrgId === actor.org.id)
      : events;

  return {
    role,
    request: {
      ...req,
      // Fremde sehen weder Adressen noch Hinweise, Referenzen oder Kontaktdaten des Auftraggebers.
      pickupAddress: involved ? req.pickupAddress : null,
      dropoffAddress: involved ? req.dropoffAddress : null,
      pickupNotes: involved ? req.pickupNotes : null,
      clientReference: role === "requester" ? req.clientReference : null,
      requesterOrg: involved
        ? req.requesterOrg
        : { ...req.requesterOrg, email: null, phone: null },
    },
    contacts,
    quotes,
    invitations,
    events: visibleEvents,
    saved: saved > 0,
  };
}

// ---------------------------------------------------------------------------
// Festpreis übernehmen (Szenario A, ohne Verhandlung)
// ---------------------------------------------------------------------------

/** Storno-Bedingungen, die bei der Annahme unverändert in die Buchung übernommen werden. */
export function cancelTermsSnapshot(req: { cancellationTerms: string | null }) {
  return { cancellationTerms: req.cancellationTerms };
}

export function scopeSnapshot(r: {
  pickupPlaceId: string; dropoffPlaceId: string; pickupAt: Date; passengers: number; luggage: number;
  skiEquipment: number; childSeats: number; vehicleCategory: VehicleCategory | null; requirements: string | null;
  flightNumber: string | null; bookingTerms: string | null;
}, vehicleCategoryOverride?: VehicleCategory): Prisma.InputJsonValue {
  return {
    pickupPlaceId: r.pickupPlaceId,
    dropoffPlaceId: r.dropoffPlaceId,
    pickupAt: r.pickupAt.toISOString(),
    passengers: r.passengers,
    luggage: r.luggage,
    skiEquipment: r.skiEquipment,
    childSeats: r.childSeats,
    vehicleCategory: vehicleCategoryOverride ?? r.vehicleCategory,
    requirements: r.requirements,
    flightNumber: r.flightNumber,
    bookingTerms: r.bookingTerms,
  };
}

/**
 * Übernimmt einen Festpreis-Auftrag. Doppelte Annahmen verhindern zwei Sperren:
 * das bedingte Statusupdate (nur OPEN → ASSIGNED, genau eine Zeile) und der
 * eindeutige Schlüssel auf Booking.requestId.
 */
export async function takeFixedPriceRequest(actor: Actor | null, requestId: string, input: { vehicleId?: string; /** Stand des Auftrags, den der Übernehmer gesehen hat */ revision?: number } = {}) {
  requireMarketAccess(actor);
  const req = await db.transferRequest.findFirst({ where: { id: requestId, ...VISIBLE_TO(actor.org.id) } });
  if (!req || req.status !== "OPEN") throw notFound("Auftrag nicht mehr verfügbar.");
  if (req.requesterOrgId === actor.org.id) throw forbidden("Eigene Aufträge können nicht übernommen werden.");
  if (input.revision !== undefined && input.revision !== req.revision) throw conflict(CHANGED_BY_REQUESTER);
  if (req.priceMode !== "FIXED" || req.priceCents == null) throw invalid("Dieser Auftrag ist verhandelbar. Bitte ein Angebot abgeben.");
  if (req.pickupAt <= new Date()) throw invalid("Die Abholzeit ist bereits vorbei.");
  const vehicleId = await ownVehicleId(actor, input.vehicleId);

  let booking;
  try {
    booking = await db.$transaction(async (tx) => {
      const locked = await tx.transferRequest.updateMany({ where: { id: requestId, status: "OPEN", revision: req.revision }, data: { status: "ASSIGNED" } });
      if (locked.count !== 1) {
        const open = await tx.transferRequest.count({ where: { id: requestId, status: "OPEN" } });
        throw conflict(open ? CHANGED_BY_REQUESTER : "Dieser Auftrag wurde soeben von einem anderen Unternehmen übernommen.");
      }
      const split = splitHandoff(req.priceCents!, req.handoffSharePercent);
      const booking = await tx.booking.create({
        data: {
          requestId,
          requesterOrgId: req.requesterOrgId,
          providerOrgId: actor.org.id,
          vehicleId,
          agreedPriceCents: split.priceCents,
          handoffSharePercent: split.percent,
          handoffShareCents: split.shareCents,
          currency: req.currency,
          scope: scopeSnapshot(req),
          ...cancelTermsSnapshot(req),
          acceptedById: actor.userId,
        },
      });
      await tx.quote.updateMany({ where: { requestId, status: "SUBMITTED" }, data: { status: "REJECTED" } });
      await markInvitationResponded(tx, requestId, actor.org.id);
      await transferEvent(tx, requestId, "booking.fixed_price_taken", { userId: actor.userId, orgId: actor.org.id }, {
        bookingId: booking.id,
        agreedPriceCents: booking.agreedPriceCents,
        handoffShareCents: booking.handoffShareCents,
      });
      return booking;
    });
  } catch (e) {
    if (e instanceof P.PrismaClientKnownRequestError && e.code === "P2002") {
      throw conflict("Dieser Auftrag wurde soeben von einem anderen Unternehmen übernommen.");
    }
    throw e;
  }
  await notifyBooked(booking.id).catch(notificationFailed);
  return booking;
}

export async function ownVehicleId(actor: OrgActor, vehicleId?: string) {
  if (!vehicleId) return undefined;
  const v = await db.vehicle.findFirst({ where: { id: vehicleId, organizationId: actor.org.id, active: true } });
  if (!v) throw invalid("Fahrzeug nicht gefunden.");
  return v.id;
}

// ---------------------------------------------------------------------------
// Angebote
// ---------------------------------------------------------------------------

const QUOTE_DECIDED = "Dieses Angebot wurde soeben entschieden oder geändert.";

export async function submitQuote(actor: Actor | null, requestId: string, input: unknown, revision?: number) {
  requirePermission(actor, "quotes.submit");
  const d = parse(quoteSchema, input);
  const now = new Date();
  const req = await db.transferRequest.findFirst({ where: { AND: [{ id: requestId }, OPEN_FOR_MARKET(now), VISIBLE_TO(actor.org.id)] } });
  if (!req) throw notFound("Auftrag nicht mehr verfügbar oder Angebotsfrist abgelaufen.");
  if (req.requesterOrgId === actor.org.id) throw forbidden("Auf eigene Aufträge kann kein Angebot abgegeben werden.");
  if (revision !== undefined && revision !== req.revision) throw conflict(CHANGED_BY_REQUESTER);
  if (d.validUntil && d.validUntil <= now) throw invalid("Die Gültigkeit des Angebots liegt in der Vergangenheit.");

  const saved = await db.$transaction(async (tx) => {
    // Sperre auf dem Auftrag: das Angebot gilt nur für den geprüften Stand, nicht für eine gleichzeitige Änderung oder Vergabe
    const [row] = await tx.$queryRaw<{ status: string; revision: number }[]>`SELECT status::text AS status, revision FROM "TransferRequest" WHERE id = ${requestId} FOR UPDATE`;
    if (row?.status !== "OPEN") throw conflict("Dieser Auftrag ist bereits vergeben.");
    if (row.revision !== req.revision) throw conflict(CHANGED_BY_REQUESTER);
    const existing = await tx.quote.findUnique({ where: { requestId_providerOrgId: { requestId, providerOrgId: actor.org.id } } });
    if (existing && (existing.status === "ACCEPTED" || existing.status === "REJECTED")) {
      throw invalid("Ihr Angebot wurde bereits entschieden.");
    }
    const quote = await tx.quote.upsert({
      where: { requestId_providerOrgId: { requestId, providerOrgId: actor.org.id } },
      create: { requestId, providerOrgId: actor.org.id, createdById: actor.userId, ...d },
      update: { ...d, createdById: actor.userId, status: "SUBMITTED", message: d.message ?? null, validUntil: d.validUntil ?? null },
    });
    await markInvitationResponded(tx, requestId, actor.org.id);
    await transferEvent(tx, requestId, "quote.submitted", { userId: actor.userId, orgId: actor.org.id }, {
      quoteId: quote.id,
      amountCents: quote.amountCents,
      vehicleCategory: quote.vehicleCategory,
    });
    return quote;
  });
  await notifyQuoteSubmitted(saved.id).catch(notificationFailed);
  return saved;
}

export async function withdrawQuote(actor: Actor | null, quoteId: string) {
  requirePermission(actor, "quotes.submit");
  const q = await db.quote.findFirst({ where: { id: quoteId, providerOrgId: actor.org.id, status: "SUBMITTED" } });
  if (!q) throw notFound();
  await db.$transaction(async (tx) => {
    const res = await tx.quote.updateMany({ where: { id: q.id, status: "SUBMITTED" }, data: { status: "WITHDRAWN" } });
    if (res.count !== 1) throw conflict(QUOTE_DECIDED);
    await transferEvent(tx, q.requestId, "quote.withdrawn", { userId: actor.userId, orgId: actor.org.id }, { quoteId });
  });
}

export async function rejectQuote(actor: Actor | null, quoteId: string) {
  requirePermission(actor, "bookings.manage");
  const q = await db.quote.findFirst({
    where: { id: quoteId, status: "SUBMITTED", request: { requesterOrgId: actor.org.id } },
  });
  if (!q) throw notFound();
  await db.$transaction(async (tx) => {
    const res = await tx.quote.updateMany({ where: { id: q.id, status: "SUBMITTED" }, data: { status: "REJECTED" } });
    if (res.count !== 1) throw conflict(QUOTE_DECIDED);
    await transferEvent(tx, q.requestId, "quote.rejected", { userId: actor.userId, orgId: actor.org.id }, { quoteId });
  });
}

/**
 * Auftraggeber nimmt ein Angebot an: daraus wird die verbindliche Buchung.
 * `seenAmountCents` ist der Preis, den er dabei gesehen hat; hat der Anbieter ihn geändert, kommt keine Buchung zustande.
 */
export async function acceptQuote(actor: Actor | null, quoteId: string, seenAmountCents?: number) {
  requirePermission(actor, "bookings.manage");
  const q = await db.quote.findFirst({
    where: { id: quoteId, request: { requesterOrgId: actor.org.id } },
    include: { request: true, providerOrg: { select: { status: true, capabilities: true } } },
  });
  if (!q) throw notFound();
  if (q.status !== "SUBMITTED") throw invalid("Dieses Angebot ist nicht mehr gültig.");
  if (seenAmountCents !== undefined && seenAmountCents !== q.amountCents) throw conflict("Der Anbieter hat sein Angebot geändert. Bitte prüfen Sie den neuen Preis.");
  if (q.validUntil && q.validUntil <= new Date()) throw invalid("Dieses Angebot ist abgelaufen.");
  // Der Anbieter muss zum Zeitpunkt der Annahme noch berechtigt sein.
  const providerOk =
    q.providerOrg.status === "ACTIVE" &&
    q.providerOrg.capabilities.some((c) => c.capability === "TRANSPORT_PROVIDER" && c.status === "VERIFIED");
  if (!providerOk) throw invalid("Das anbietende Unternehmen ist derzeit nicht freigeschaltet.");
  const req = q.request;

  let booking;
  try {
    booking = await db.$transaction(async (tx) => {
      const locked = await tx.transferRequest.updateMany({ where: { id: req.id, status: "OPEN", revision: req.revision }, data: { status: "ASSIGNED" } });
      if (locked.count !== 1) throw conflict("Dieser Auftrag ist bereits vergeben.");
      const split = splitHandoff(q.amountCents, req.handoffSharePercent);
      const booking = await tx.booking.create({
        data: {
          requestId: req.id,
          quoteId: q.id,
          requesterOrgId: req.requesterOrgId,
          providerOrgId: q.providerOrgId,
          agreedPriceCents: split.priceCents,
          handoffSharePercent: split.percent,
          handoffShareCents: split.shareCents,
          currency: req.currency,
          scope: scopeSnapshot(req, q.vehicleCategory),
          ...cancelTermsSnapshot(req),
          acceptedById: actor.userId,
        },
      });
      // updatedAt: das Angebot ist noch genau das oben geprüfte (nicht zurückgezogen, nicht geändert)
      const taken = await tx.quote.updateMany({ where: { id: q.id, status: "SUBMITTED", updatedAt: q.updatedAt }, data: { status: "ACCEPTED" } });
      if (taken.count !== 1) throw conflict(QUOTE_DECIDED);
      await tx.quote.updateMany({ where: { requestId: req.id, status: "SUBMITTED", id: { not: q.id } }, data: { status: "REJECTED" } });
      await transferEvent(tx, req.id, "quote.accepted", { userId: actor.userId, orgId: actor.org.id }, {
        quoteId: q.id,
        bookingId: booking.id,
        agreedPriceCents: q.amountCents,
        handoffShareCents: booking.handoffShareCents,
      });
      return booking;
    });
  } catch (e) {
    if (e instanceof P.PrismaClientKnownRequestError && e.code === "P2002") throw conflict("Dieser Auftrag ist bereits vergeben.");
    throw e;
  }
  await notifyBooked(booking.id).catch(notificationFailed);
  return booking;
}

// ---------------------------------------------------------------------------
// Durchführung
// ---------------------------------------------------------------------------

const BOOKING_TO_REQUEST: Record<string, TransferStatus> = {
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  DISPUTED: "DISPUTED",
  NO_SHOW: "NO_SHOW",
};

type BookingFrom = "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "NO_SHOW";
type BookingTo = "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "DISPUTED" | "NO_SHOW";

export async function transitionBooking(
  actor: OrgActor,
  bookingId: string,
  who: "provider" | "either",
  from: BookingFrom[],
  to: BookingTo,
  eventType: string,
  note?: string,
) {
  const where: Prisma.BookingWhereInput =
    who === "provider"
      ? { id: bookingId, providerOrgId: actor.org.id }
      : { id: bookingId, OR: [{ providerOrgId: actor.org.id }, { requesterOrgId: actor.org.id }] };
  const b = await db.booking.findFirst({ where });
  if (!b) throw notFound();
  if (who === "either") requireBookingSide(actor, b);
  const now = new Date();
  await db.$transaction(async (tx) => {
    const res = await tx.booking.updateMany({
      where: { id: b.id, status: { in: from } },
      data: {
        status: to,
        ...(to === "COMPLETED" ? { completedAt: now, completionNote: note ?? null } : {}),
        ...(to === "IN_PROGRESS" ? {} : { tripStage: null, tripStageAt: now }),
        ...(to === "CANCELLED" ? { cancelledAt: now, cancelledByOrgId: actor.org.id } : {}),
      },
    });
    if (res.count !== 1) throw invalid("Dieser Statuswechsel ist im aktuellen Zustand nicht möglich.");
    await tx.transferRequest.update({ where: { id: b.requestId }, data: { status: BOOKING_TO_REQUEST[to] } });
    await transferEvent(tx, b.requestId, eventType, { userId: actor.userId, orgId: actor.org.id }, note ? { note } : undefined);
  });
  await notifyBookingStatus(b.id, eventType, actor.org.id, note).catch(notificationFailed);
}

export async function startTrip(actor: Actor | null, bookingId: string) {
  requirePermission(actor, "jobs.accept");
  return transitionBooking(actor, bookingId, "provider", ["CONFIRMED"], "IN_PROGRESS", "booking.started");
}

export async function completeTrip(actor: Actor | null, bookingId: string, note?: string) {
  requirePermission(actor, "jobs.accept");
  const n = note?.trim().slice(0, 500) || undefined;
  return transitionBooking(actor, bookingId, "provider", ["CONFIRMED", "IN_PROGRESS"], "COMPLETED", "booking.completed", n);
}

/**
 * Storno einer bestätigten Buchung. Was daraus folgt, regeln die Unternehmen nach den vereinbarten
 * Stornobedingungen direkt miteinander; Transferborsa hält nur fest, wer wann mit welchem Grund storniert hat.
 * - Auftraggeber: Buchung storniert.
 * - Ausführendes Unternehmen vor der Abholzeit: wie „Zurückgeben“, die Fahrt geht zurück in die Börse.
 *   Danach: storniert.
 */
export async function cancelBooking(actor: Actor | null, bookingId: string, reason: string) {
  requirePermission(actor, "org.read");
  if (!actorCan(actor, "bookings.manage") && !actorCan(actor, "jobs.accept")) throw forbidden();
  const r = reason.trim().slice(0, 500);
  if (!r) throw invalid("Bitte einen Grund für die Stornierung angeben.");
  const b = await db.booking.findFirst({
    where: { id: bookingId, OR: [{ providerOrgId: actor.org.id }, { requesterOrgId: actor.org.id }] },
    include: { request: { select: { pickupAt: true } } },
  });
  if (!b) throw notFound();
  if (b.providerOrgId === actor.org.id && b.requesterOrgId !== actor.org.id) {
    if (b.status === "CONFIRMED" && b.request.pickupAt > new Date()) {
      return returnBooking(actor, bookingId, r);
    }
    return transitionBooking(actor, bookingId, "either", ["CONFIRMED"], "CANCELLED", "booking.cancelled", r);
  }
  return transitionBooking(actor, bookingId, "either", ["CONFIRMED"], "CANCELLED", "booking.cancelled", r);
}

/**
 * Fahrgast nicht erschienen. Meldet der zugewiesene Fahrer oder die Disposition des ausführenden Unternehmens,
 * frühestens wenn der Fahrer „am Abholort“ gemeldet hat und die Abholzeit 30 Minuten (mit Flugnummer 60)
 * vorbei ist. Nur dokumentiert, ohne Gebühr; beide Seiten können eine Stellungnahme abgeben.
 */
export async function reportNoShow(actor: Actor | null, bookingId: string, note?: string) {
  requirePermission(actor, "org.read");
  const dispatch = actorCan(actor, "jobs.accept");
  if (!dispatch && !actorCan(actor, "trips.drive")) throw forbidden();
  const b = await db.booking.findFirst({
    where: { id: bookingId, providerOrgId: actor.org.id, ...(dispatch ? {} : { driverId: actor.userId }) },
    include: { request: { select: { pickupAt: true, flightNumber: true } } },
  });
  if (!b) throw notFound();
  if (b.status !== "IN_PROGRESS" || b.tripStage !== "AT_PICKUP") {
    throw invalid("Ein No-Show kann erst gemeldet werden, wenn der Fahrer am Abholort ist.");
  }
  if (new Date() < noShowAllowedFrom(b.request.pickupAt, b.request.flightNumber)) {
    throw invalid(b.request.flightNumber
      ? "Bei Abholungen mit Flug kann ein No-Show erst 60 Minuten nach der Abholzeit gemeldet werden."
      : "Ein No-Show kann erst 30 Minuten nach der Abholzeit gemeldet werden.");
  }
  const n = note?.trim().slice(0, 500) || undefined;
  return transitionBooking(actor, bookingId, "provider", ["IN_PROGRESS"], "NO_SHOW", "booking.no_show", n);
}

/**
 * Stellungnahme zu einem Storno oder No-Show: jede der beiden Seiten einmal. Sie steht im Verlauf und auf dem
 * Storno-Beleg und ändert den Status nicht. Einen Streit entscheidet Transferborsa nicht.
 */
export async function addBookingStatement(actor: Actor | null, bookingId: string, text: string) {
  requirePermission(actor, "org.read");
  if (!actorCan(actor, "bookings.manage") && !actorCan(actor, "jobs.accept")) throw forbidden();
  const note = text.trim().slice(0, 1000);
  if (!note) throw invalid("Bitte eine Stellungnahme eingeben.");
  const b = await db.booking.findFirst({
    where: { id: bookingId, OR: [{ providerOrgId: actor.org.id }, { requesterOrgId: actor.org.id }] },
    select: { id: true, requestId: true, status: true },
  });
  if (!b) throw notFound();
  if (!isCancelClosed(b.status)) throw invalid("Eine Stellungnahme ist nur zu einem Storno oder No-Show möglich.");
  await db.$transaction(async (tx) => {
    // Sperre auf der Buchung, damit zwei gleichzeitige Stellungnahmen derselben Firma nicht beide durchgehen
    await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${b.id} FOR UPDATE`;
    const done = await tx.transferEvent.count({ where: { requestId: b.requestId, type: "booking.statement", actorOrgId: actor.org.id } });
    if (done) throw conflict("Ihr Unternehmen hat bereits eine Stellungnahme abgegeben.");
    await transferEvent(tx, b.requestId, "booking.statement", { userId: actor.userId, orgId: actor.org.id }, { note });
  });
  await notifyBookingStatus(b.id, "booking.statement", actor.org.id, note).catch(notificationFailed);
}

export async function disputeBooking(actor: Actor | null, bookingId: string, reason: string) {
  requirePermission(actor, "org.read");
  if (!actorCan(actor, "bookings.manage") && !actorCan(actor, "jobs.accept")) throw forbidden();
  const r = reason.trim().slice(0, 1000);
  if (!r) throw invalid("Bitte beschreiben Sie das Problem.");
  return transitionBooking(actor, bookingId, "either", ["CONFIRMED", "IN_PROGRESS", "COMPLETED"], "DISPUTED", "booking.disputed", r);
}

// ---------------------------------------------------------------------------
// Ansichten der Börse
// ---------------------------------------------------------------------------

export async function listOwnRequests(actor: Actor | null, statuses?: TransferStatus[]) {
  requirePermission(actor, "transfers.request");
  return db.transferRequest.findMany({
    where: { requesterOrgId: actor.org.id, status: statuses ? { in: statuses } : undefined },
    orderBy: { pickupAt: "asc" },
    take: 200,
    include: {
      _count: { select: { quotes: { where: { status: "SUBMITTED" } } } },
      booking: { select: { id: true, agreedPriceCents: true, handoffShareCents: true, status: true, providerOrg: { select: { name: true } } } },
    },
  });
}

/** Eingegangene Angebote auf eigene, noch offene Aufträge. */
export async function listIncomingQuotes(actor: Actor | null) {
  requirePermission(actor, "bookings.manage");
  return db.quote.findMany({
    where: { status: "SUBMITTED", request: { requesterOrgId: actor.org.id, status: "OPEN" } },
    orderBy: [{ request: { pickupAt: "asc" } }, { amountCents: "asc" }],
    include: {
      providerOrg: { select: { name: true, city: true } },
      request: { select: { id: true, number: true, pickupPlaceId: true, dropoffPlaceId: true, pickupAt: true, passengers: true, priceCents: true, priceMode: true, handoffSharePercent: true } },
    },
  });
}

export async function listOwnQuotes(actor: Actor | null) {
  requirePermission(actor, "quotes.submit");
  return db.quote.findMany({
    where: { providerOrgId: actor.org.id, status: { in: ["SUBMITTED", "REJECTED", "WITHDRAWN"] }, request: { pickupAt: { gt: new Date(Date.now() - 7 * 86400_000) } } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { request: { select: { id: true, number: true, pickupPlaceId: true, dropoffPlaceId: true, pickupAt: true, status: true, handoffSharePercent: true } } },
  });
}

/** Buchungen, an denen die eigene Organisation beteiligt ist. */
export async function listBookings(
  actor: Actor | null,
  side: "provider" | "requester" | "both",
  statuses: ("CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "DISPUTED" | "NO_SHOW")[],
) {
  requirePermission(actor, "org.read");
  const orgId = actor.org.id;
  const where: Prisma.BookingWhereInput = {
    status: { in: statuses },
    // Fahrer sehen nur die eigenen Fahrten.
    ...(actor.org.role === "DRIVER" ? { driverId: actor.userId } : {}),
    ...(side === "provider"
      ? { providerOrgId: orgId }
      : side === "requester"
        ? { requesterOrgId: orgId }
        : { OR: [{ providerOrgId: orgId }, { requesterOrgId: orgId }] }),
  };
  return db.booking.findMany({
    where,
    orderBy: { request: { pickupAt: "asc" } },
    take: 200,
    include: {
      request: { select: { id: true, number: true, kind: true, pickupPlaceId: true, dropoffPlaceId: true, pickupAt: true, passengers: true, luggage: true } },
      providerOrg: { select: { id: true, name: true } },
      requesterOrg: { select: { id: true, name: true } },
    },
  });
}
