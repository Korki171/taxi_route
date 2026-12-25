import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { sentEmails } from "@/server/email";
import { createSession } from "@/server/auth/session";
import { loadActor } from "@/server/authz/context";
import { confirmEmail, deleteAccount, sendEmailVerification } from "@/server/services/account";
import { login } from "@/server/services/auth";
import { createTransferRequest } from "@/server/services/marketplace";
import { requestCapabilityReview } from "@/server/services/organizations";
import { addDocument, addMember, createAdmin, register, requestInput, verifiedAgency } from "./helpers";

const password = "sehr-sicheres-pw";

describe("E-Mail bestätigen", () => {
  it("Prüfung geht erst nach der Bestätigung, der Link gilt einmal und nur der neueste", async () => {
    const a = await register("TRAVEL_AGENCY");
    await db.user.update({ where: { id: a.user.id }, data: { emailVerifiedAt: null } });
    const fresh = () => loadActor(a.user.id, a.org.id);
    await expect(requestCapabilityReview(await fresh(), "TRANSFER_BOOKER")).rejects.toMatchObject({ code: "VALIDATION" });
    const link = () => sentEmails.at(-1)!.text.match(/email-bestaetigen\/(\S+)/)![1];
    await sendEmailVerification(a.user.id);
    const old = link();
    await sendEmailVerification(a.user.id);
    await expect(confirmEmail(old)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await confirmEmail(link());
    await expect(confirmEmail(link())).rejects.toMatchObject({ code: "NOT_FOUND" });
    await requestCapabilityReview(await fresh(), "TRANSFER_BOOKER");
  });

  it("abgelaufener Link gilt nicht", async () => {
    const a = await register("TRAVEL_AGENCY");
    await db.user.update({ where: { id: a.user.id }, data: { emailVerifiedAt: null } });
    await sendEmailVerification(a.user.id);
    await db.user.update({ where: { id: a.user.id }, data: { emailVerifyExpiresAt: new Date(Date.now() - 1000) } });
    await expect(confirmEmail(sentEmails.at(-1)!.text.match(/email-bestaetigen\/(\S+)/)![1])).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("Konto löschen", () => {
  it("entfernt persönliche Daten, Nachweise und Sitzungen; andere Betriebe bleiben unberührt", async () => {
    const a = await register("TRANSPORT_COMPANY");
    const b = await register("TRANSPORT_COMPANY");
    await addDocument(a.org.id, "INSURANCE", "APPROVED");
    await addDocument(b.org.id, "INSURANCE", "APPROVED");
    await createSession(a.user.id, a.org.id);
    await expect(deleteAccount(a.actor, { password: "falsch" })).rejects.toMatchObject({ code: "VALIDATION" });
    await deleteAccount(a.actor, { password });

    const user = await db.user.findUniqueOrThrow({ where: { id: a.user.id } });
    expect(user).toMatchObject({ name: "Gelöschtes Konto", status: "DISABLED" });
    expect(user.email).not.toBe(a.user.email);
    expect(await db.session.count({ where: { userId: a.user.id } })).toBe(0);
    expect(await db.verificationDocument.count({ where: { organizationId: a.org.id } })).toBe(0);
    expect(await db.verificationDocument.count({ where: { organizationId: b.org.id } })).toBe(1);
    expect(await db.organization.findUniqueOrThrow({ where: { id: a.org.id } })).toMatchObject({ status: "SUSPENDED", phone: "", contactPerson: null, name: a.org.name });
    await expect(login({ email: a.user.email, password })).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("nicht bei offenen Aufträgen, und dann ändert sich nichts", async () => {
    const a = await verifiedAgency();
    await createTransferRequest(a.actor, requestInput());
    await expect(deleteAccount(a.actor, { password })).rejects.toMatchObject({ code: "VALIDATION" });
    expect(await db.organization.findUniqueOrThrow({ where: { id: a.org.id } })).toMatchObject({ status: "ACTIVE", email: a.org.email });
  });

  it("der letzte Inhaber muss erst übergeben, ein Mitglied kann gehen ohne das Unternehmen zu schließen", async () => {
    const a = await register("TRANSPORT_COMPANY");
    const m = await addMember(a.org.id, "DISPATCHER");
    await expect(deleteAccount(a.actor, { password })).rejects.toMatchObject({ code: "VALIDATION" });
    await deleteAccount(m.actor, { password: "x".repeat(12) });
    expect(await db.organization.findUniqueOrThrow({ where: { id: a.org.id } })).toMatchObject({ status: "ACTIVE" });
    expect(await db.membership.count({ where: { organizationId: a.org.id } })).toBe(1);
  });

  it("Administratoren lassen sich so nicht löschen", async () => {
    await expect(deleteAccount(await createAdmin(), { password: "x".repeat(12) })).rejects.toMatchObject({ code: "VALIDATION" });
  });
});
