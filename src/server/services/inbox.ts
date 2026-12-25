import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { T } from "@/lib/i18n";
import { placeName } from "@/lib/places";
import { requirePermission, type Actor } from "../authz/context";
import { MESSAGE_TITLE } from "../notifications";
import { referenceOf } from "./marketplace";
import { VISIBLE_TO } from "./visibility";

const KEEP_DAYS = 30;
const SHOWN = 50;

/** Glocke: die letzten Mitteilungen des Unternehmens, gelesen je Person. Neue Mitglieder sehen nur, was seit ihrem Beitritt kam. */
export async function listNotifications(actor: Actor | null, t: T, dateTime: (x: Date) => string) {
  requirePermission(actor, "org.read");
  const orgId = actor.org.id;
  const member = await db.membership.findUnique({ where: { userId_organizationId: { userId: actor.userId, organizationId: orgId } }, select: { createdAt: true } });
  const rows = await db.notification.findMany({
    where: { orgId, createdAt: { gte: member?.createdAt ?? new Date() } },
    orderBy: { createdAt: "desc" },
    take: SHOWN,
    include: { request: { select: { number: true, pickupPlaceId: true, dropoffPlaceId: true, pickupAt: true } } },
  });
  // Vergebene oder zurückgezogene Aufträge anderer lassen sich nicht mehr öffnen: dann ohne Link.
  const openable = new Set((await db.transferRequest.findMany({
    where: {
      id: { in: rows.map((n) => n.requestId) },
      OR: [{ requesterOrgId: orgId }, { booking: { providerOrgId: orgId } }, { status: "OPEN", ...VISIBLE_TO(orgId) }],
    },
    select: { id: true },
  })).map((r) => r.id));
  const items = rows.map((n) => {
    const raw = n.vars as Record<string, string | number>;
    const vars = {
      ...raw,
      ...(raw.status ? { status: t(String(raw.status)) } : {}),
      ref: referenceOf(n.request.number),
      route: `${t(placeName(n.request.pickupPlaceId))} → ${t(placeName(n.request.dropoffPlaceId))}`,
      pickup: dateTime(n.request.pickupAt),
    };
    return {
      id: n.id,
      title: t(n.title, vars),
      body: t(n.body, vars),
      at: n.createdAt.toISOString(),
      when: dateTime(n.createdAt),
      href: openable.has(n.requestId) ? `/boerse/auftrag/${n.requestId}${n.title === MESSAGE_TITLE ? "#nachrichten" : ""}` : null,
      unread: !n.readBy.includes(actor.userId),
      message: n.title === MESSAGE_TITLE,
    };
  });
  const unread = items.filter((n) => n.unread);
  return { items, unread: unread.length, unreadMessages: unread.filter((n) => n.message).length };
}

/** Als gelesen merken: alle, oder nur die zu einem Auftrag (beim Öffnen des Auftrags). */
export async function markNotificationsRead(actor: Actor | null, requestId?: string) {
  requirePermission(actor, "org.read");
  const where: Prisma.NotificationWhereInput = { orgId: actor.org.id, requestId, NOT: { readBy: { has: actor.userId } } };
  await db.notification.updateMany({ where, data: { readBy: { push: actor.userId } } });
}

export async function deleteOldNotifications() {
  return (await db.notification.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } } })).count;
}
