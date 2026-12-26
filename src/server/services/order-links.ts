import { z } from "zod";
import { db } from "@/lib/db";
import { getPlace, isPlaceId } from "@/lib/places";
import { requirePermission, type Actor, type OrgActor } from "../authz/context";
import { invalid, notFound } from "../errors";
import { notificationFailed, notifyLinkOrder } from "../notifications";
import { rateLimit } from "../rate-limit";
import { emailSchema, parse } from "../validation";
import { audit } from "./audit";
import { createTransferRequest, referenceOf } from "./marketplace";

export const MAX_ORDER_LINKS = 20;

/** Bestelllinks verwaltet, wer das Unternehmen verwalten und Aufträge einstellen darf. */
function requireManage(actor: Actor | null): asserts actor is OrgActor {
  requirePermission(actor, "org.update");
  requirePermission(actor, "transfers.request");
}

const linkSchema = z.object({
  label: z.string().trim().min(2, "Bitte einen Namen angeben").max(80),
  placeId: z.string().refine(isPlaceId, "Unbekannter Ort"),
  address: z.string().trim().min(5, "Bitte die genaue Adresse angeben").max(200),
  email: emailSchema,
  audience: z.enum(["OWN", "PARTNERS", "MARKET"]),
});

export async function createOrderLink(actor: Actor | null, input: unknown) {
  requireManage(actor);
  const d = parse(linkSchema, input);
  const orgId = actor.org.id;
  if ((await db.orderLink.count({ where: { orgId, revokedAt: null } })) >= MAX_ORDER_LINKS) throw invalid("Mehr als 20 Bestelllinks sind nicht möglich.");
  if (d.audience === "PARTNERS" && !(await db.partnerLink.count({ where: { orgId } }))) throw invalid("Sie haben noch keine Partner. Bitte unter „Unternehmen“ Partner hinzufügen.");
  const link = await db.orderLink.create({ data: { ...d, orgId, createdById: actor.userId } });
  await audit(db, { actorUserId: actor.userId, organizationId: orgId, action: "orderlink.created", targetId: link.id });
  return link;
}

export async function listOrderLinks(actor: Actor | null) {
  requireManage(actor);
  return db.orderLink.findMany({ where: { orgId: actor.org.id, revokedAt: null }, orderBy: { createdAt: "asc" }, include: { _count: { select: { requests: true } } } });
}

/** Endgültig: der Link nimmt nichts mehr an. Schon bestellte Fahrten laufen weiter und werden weiter gemeldet. */
export async function revokeOrderLink(actor: Actor | null, id: string) {
  requireManage(actor);
  const res = await db.orderLink.updateMany({ where: { id, orgId: actor.org.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (!res.count) throw notFound();
  await audit(db, { actorUserId: actor.userId, organizationId: actor.org.id, action: "orderlink.revoked", targetId: id });
}

/** Bestellseite ohne Login. Gesperrte oder nicht freigeschaltete Unternehmen nehmen nichts an. */
export async function openOrderLink(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const link = await db.orderLink.findUnique({ where: { token }, include: { org: { select: { id: true, name: true, phone: true, type: true, status: true, capabilities: true } } } });
  if (!link || link.revokedAt || link.org.status !== "ACTIVE") return null;
  return link.org.capabilities.some((c) => c.capability === "TRANSFER_BOOKER" && c.status === "VERIFIED") ? link : null;
}

const orderSchema = z.object({
  direction: z.enum(["FROM", "TO"]),
  placeId: z.string(),
  address: z.string().trim().max(200).optional(),
  pickupAt: z.string(),
  passengers: z.string(),
  luggage: z.string().optional(),
  skiEquipment: z.string().optional(),
  childSeats: z.string().optional(),
  flightNumber: z.string().optional(),
  passengerName: z.string().trim().min(2, "Bitte den Namen des Fahrgasts angeben").max(120),
  passengerPhone: z.string().optional(),
  clientReference: z.string().optional(),
  pickupNotes: z.string().optional(),
  priceCents: z.union([z.string(), z.number()]).optional(),
});

/**
 * Bestellung über den Link. Auftraggeber ist das Unternehmen, dem der Link gehört; ohne Anmeldung lässt sich
 * nur bestellen, nichts einsehen. Wer den Auftrag zuerst sieht, legt der Link fest, nie das Formular.
 */
export async function orderViaLink(token: string, input: unknown) {
  const link = await openOrderLink(token);
  if (!link) throw notFound("Dieser Bestelllink ist nicht mehr gültig.");
  const { direction, placeId, address, ...d } = parse(orderSchema, input);
  await rateLimit(`orderlink:${link.id}`, 30, 60);
  const actor: OrgActor = {
    userId: link.createdById, email: link.email, name: link.label, isPlatformAdmin: false, emailVerified: true,
    org: { id: link.orgId, name: link.org.name, type: link.org.type, status: link.org.status, role: "BOOKER", capabilities: Object.fromEntries(link.org.capabilities.map((c) => [c.capability, c.status])) },
  };
  const { escalateDefaultMinutes } = await db.organization.findUniqueOrThrow({ where: { id: link.orgId }, select: { escalateDefaultMinutes: true } });
  // Sind inzwischen alle Partner entfernt, geht die Bestellung nicht ungefragt an die ganze Börse.
  const audience = link.audience === "PARTNERS" && !(await db.partnerLink.count({ where: { orgId: link.orgId } })) ? "OWN" : link.audience;
  const from = direction === "FROM";
  const req = await createTransferRequest(actor, {
    ...d,
    kind: getPlace(placeId)?.airport || getPlace(link.placeId)?.airport ? "AIRPORT" : "OTHER",
    pickupPlaceId: from ? link.placeId : placeId,
    pickupAddress: from ? link.address : address,
    dropoffPlaceId: from ? placeId : link.placeId,
    dropoffAddress: from ? address : link.address,
    priceMode: d.priceCents ? "FIXED" : "NEGOTIABLE",
    audience,
    escalateAfterMinutes: escalateDefaultMinutes ?? undefined,
  }, link.id);
  await notifyLinkOrder(req.id).catch(notificationFailed);
  return referenceOf(req.number);
}
