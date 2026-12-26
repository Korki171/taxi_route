import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "../auth/password";
import { generateToken, hashToken } from "../auth/tokens";
import type { Actor } from "../authz/context";
import { appUrl, sendAll } from "../email";
import { AppError, invalid, notFound } from "../errors";
import { rateLimit } from "../rate-limit";
import { parse } from "../validation";
import { audit } from "./audit";

const VERIFY_TTL_MS = 3 * 24 * 3600_000;

/** Schickt den Bestätigungslink. Es gilt immer nur der zuletzt verschickte. */
export async function sendEmailVerification(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.emailVerifiedAt) return;
  await rateLimit(`verify:${userId}`, 5, 60);
  const token = generateToken();
  await db.user.update({ where: { id: userId }, data: { emailVerifyHash: hashToken(token), emailVerifyExpiresAt: new Date(Date.now() + VERIFY_TTL_MS) } });
  await sendAll([{
    to: user.email,
    subject: "Transferborsa: E-Mail-Adresse bestätigen / Confirm your email",
    text: [
      `Hallo ${user.name},`,
      "",
      "bitte bestätigen Sie Ihre E-Mail-Adresse. Der Link ist drei Tage gültig:",
      appUrl(`/email-bestaetigen/${token}`),
      "",
      "Wenn Sie sich nicht bei Transferborsa registriert haben, ignorieren Sie diese E-Mail.",
      "",
      "—",
      "Use the link above within three days to confirm your email address. If you did not sign up, ignore this email.",
    ].join("\n"),
  }]);
}

export async function confirmEmail(token: string) {
  const res = await db.user.updateMany({
    where: { emailVerifyHash: hashToken(token), emailVerifyExpiresAt: { gt: new Date() }, status: "ACTIVE" },
    data: { emailVerifiedAt: new Date(), emailVerifyHash: null, emailVerifyExpiresAt: null },
  });
  if (res.count !== 1) throw notFound("Der Link ist ungültig oder abgelaufen.");
}

/**
 * Löscht das eigene Konto. Persönliche Daten verschwinden, die Zeile bleibt anonym stehen, weil Buchungen
 * und Verlauf der Geschäftspartner darauf verweisen. Wer allein in einem Unternehmen ist, schließt es mit:
 * Nachweise, Fahrgastdaten und Kontakte werden gelöscht. Firmenname und Buchungen bleiben für die Abrechnung.
 */
export async function deleteAccount(actor: Actor | null, input: unknown) {
  if (!actor) throw new AppError("UNAUTHENTICATED", "Bitte melden Sie sich an.");
  const { password } = parse(z.object({ password: z.string().min(1).max(200) }), input);
  await rateLimit(`delete:${actor.userId}`, 5, 15);
  const user = await db.user.findUniqueOrThrow({ where: { id: actor.userId } });
  if (!(await verifyPassword(password, user.passwordHash))) throw invalid("Das Passwort stimmt nicht.");
  if (user.isPlatformAdmin) throw invalid("Ein Administrator-Konto lässt sich hier nicht löschen.");
  const passwordHash = await hashPassword(generateToken());
  const busy = () => invalid("Es gibt noch offene Aufträge oder Fahrten. Bitte schließen Sie diese zuerst ab.");

  await db.$transaction(async (tx) => {
    const own = await tx.membership.findMany({ where: { userId: user.id } });
    for (const m of own) {
      const orgId = m.organizationId;
      const others = await tx.membership.findMany({ where: { organizationId: orgId, userId: { not: user.id } }, select: { role: true } });
      if (others.length) {
        if (m.role === "OWNER" && !others.some((o) => o.role === "OWNER")) throw invalid("Bitte machen Sie zuerst ein anderes Mitglied zum Inhaber.");
        continue;
      }
      // Zuerst sperren und Angebote zurückziehen, damit währenddessen keine neue Buchung entsteht.
      await tx.organization.update({
        where: { id: orgId },
        data: { status: "SUSPENDED", email: `geloescht-${orgId}@transferborsa.invalid`, phone: "", website: null, contactPerson: null, mailNewJobs: false },
      });
      await tx.quote.updateMany({ where: { providerOrgId: orgId, status: "SUBMITTED" }, data: { status: "WITHDRAWN" } });
      await tx.tenderBid.updateMany({ where: { providerOrgId: orgId, status: "SUBMITTED" }, data: { status: "WITHDRAWN" } });
      await tx.tender.updateMany({ where: { requesterOrgId: orgId, status: "OPEN" }, data: { status: "CLOSED" } });
      await tx.capacityOffer.updateMany({ where: { organizationId: orgId }, data: { status: "WITHDRAWN" } });
      await tx.transferRequest.updateMany({ where: { requesterOrgId: orgId, status: "OPEN", pickupAt: { lt: new Date() } }, data: { status: "CANCELLED" } });
      const open = await tx.transferRequest.count({ where: { requesterOrgId: orgId, status: "OPEN" } })
        + await tx.booking.count({ where: { status: { in: ["CONFIRMED", "IN_PROGRESS"] }, OR: [{ providerOrgId: orgId }, { requesterOrgId: orgId }] } });
      if (open) throw busy();
      await tx.passengerContact.deleteMany({ where: { request: { requesterOrgId: orgId } } });
      await tx.verificationDocument.deleteMany({ where: { organizationId: orgId } });
      await tx.invitation.deleteMany({ where: { organizationId: orgId } });
      await tx.partnerLink.deleteMany({ where: { OR: [{ orgId }, { partnerOrgId: orgId }] } });
      await tx.orderLink.deleteMany({ where: { orgId } });
      await tx.jobAlert.deleteMany({ where: { organizationId: orgId } });
      await tx.savedRequest.deleteMany({ where: { orgId } });
      await tx.notification.deleteMany({ where: { orgId } });
      await tx.vehicle.updateMany({ where: { organizationId: orgId }, data: { active: false, licensePlate: null } });
    }
    if (await tx.booking.count({ where: { driverId: user.id, status: "IN_PROGRESS" } })) throw busy();
    await tx.booking.updateMany({ where: { driverId: user.id, status: "CONFIRMED" }, data: { driverId: null } });
    await tx.driverShift.deleteMany({ where: { userId: user.id } });
    await tx.membership.deleteMany({ where: { userId: user.id } });
    await tx.pushSubscription.deleteMany({ where: { userId: user.id } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.loginChallenge.deleteMany({ where: { userId: user.id } });
    await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await tx.user.update({
      where: { id: user.id },
      data: {
        email: `geloescht-${user.id}@transferborsa.invalid`, name: "Gelöschtes Konto", phone: null, passwordHash,
        status: "DISABLED", emailVerifiedAt: null, emailVerifyHash: null, emailVerifyExpiresAt: null,
      },
    });
    await audit(tx, { actorUserId: user.id, action: "user.deleted", targetId: user.id });
  }, { timeout: 20_000 });

  await sendAll([{
    to: user.email,
    subject: "Transferborsa: Ihr Konto wurde gelöscht / Your account was deleted",
    text: "Ihr Konto bei Transferborsa wurde gelöscht.\n\n—\nYour Transferborsa account was deleted.",
  }]);
}
