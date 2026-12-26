"use server";

import type { Capability } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, invalidateSession } from "@/server/auth/session";
import { AppError, invalid } from "@/server/errors";
import { adminReviewCapability, adminReviewDocument, adminSetOrganizationPlan, adminSetOrganizationStatus } from "@/server/services/admin";
import { login, setTwoFactorEmail, switchActiveOrganization, verifyLoginCode } from "@/server/services/auth";
import { deleteDocument, uploadDocument } from "@/server/services/documents";
import { addJobAlert, removeJobAlert, sendMessage, updateJobAlerts } from "@/server/services/messages";
import { markNotificationsRead } from "@/server/services/inbox";
import { returnBooking, uploadBookingDocument } from "@/server/services/booking-extras";
import { adminResolveRatingReport, rateBooking, replyToRating, reportRating } from "@/server/services/ratings";
import { awardTender, closeTender, createTender, submitTenderBid, withdrawTenderBid } from "@/server/services/tenders";
import { addPartner, advanceAudience, blockOrg, removePartner, takeOwnRequest, unblockOrg, setEscalation, updateEscalationDefault } from "@/server/services/partners";
import {
  acceptInvitation,
  changeMemberRole,
  inviteMember,
  registerViaInvitation,
  removeMember,
  revokeInvitation,
} from "@/server/services/members";
import { addLocation, removeLocation, requestCapabilityReview, updateOrganizationProfile, updateTransportProfile } from "@/server/services/organizations";
import { confirmEmail, deleteAccount, sendEmailVerification } from "@/server/services/account";
import { createOrderLink, orderViaLink, revokeOrderLink } from "@/server/services/order-links";
import { registerOrganization, registerQuick } from "@/server/services/registration";
import { createVehicle, publishCapacity, setCapacityStatus, setVehicleActive } from "@/server/services/fleet";
import { assignBooking } from "@/server/services/dispatch";
import { advanceTrip, endShift, startShift } from "@/server/services/driver";
import {
  acceptQuote,
  cancelBooking,
  cancelTransferRequest,
  completeTrip,
  createTransferSeries,
  declineInvitation,
  disputeBooking,
  reportNoShow,
  addBookingStatement,
  inviteProviders,
  openRequestToMarket,
  rejectQuote,
  setRequestSaved,
  startTrip,
  submitQuote,
  takeFixedPriceRequest,
  updateTransferRequest,
  withdrawQuote,
} from "@/server/services/marketplace";
import { fromLocalInput } from "@/lib/format";
import { parseEuroToCents } from "@/lib/money";
import { rateLimit } from "@/server/rate-limit";
import { safeInternalPath } from "@/lib/safe-path";
import { requestPasswordReset, resetPassword } from "@/server/services/password-reset";
import {
  clientIp,
  clearSessionCookie,
  formObject,
  getActor,
  getSession,
  getSessionToken,
  runAction,
  setSessionCookie,
  withParam,
} from "@/server/web";

const ORG_FIELDS = [
  "name", "legalName", "street", "postalCode", "city", "country",
  "email", "phone", "website", "vatId", "registerNumber", "contactPerson",
];

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

// ---------- Authentifizierung ----------

export async function registerAction(fd: FormData) {
  await runAction("/register", async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`register:ip:${ip}`, 5, 60);
    const { user, organization } = await registerOrganization({
      user: { name: str(fd, "userName"), email: str(fd, "userEmail"), password: str(fd, "password") },
      organization: { type: str(fd, "type"), ...formObject(fd, ORG_FIELDS) },
    });
    await sendEmailVerification(user.id);
    const s = await createSession(user.id, organization.id);
    await setSessionCookie(s.token, s.expiresAt);
    return "/dashboard";
  });
}

/** Kurze Registrierung (sechs Felder), danach zurück zum geteilten Auftrag. */
export async function quickRegisterAction(fd: FormData) {
  const next = safeInternalPath(str(fd, "next"), "");
  await runAction(`/register/schnell${next ? `?next=${encodeURIComponent(next)}` : ""}`, async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`register:ip:${ip}`, 5, 60);
    const { user, organization } = await registerQuick({
      company: str(fd, "company"), name: str(fd, "name"), city: str(fd, "city"),
      phone: str(fd, "phone"), email: str(fd, "email"), password: str(fd, "password"),
    });
    await sendEmailVerification(user.id);
    const s = await createSession(user.id, organization.id);
    await setSessionCookie(s.token, s.expiresAt);
    return next || "/dashboard";
  });
}

export async function loginAction(fd: FormData) {
  const next = str(fd, "next");
  await runAction("/login", async () => {
    const s = await login({ email: str(fd, "email"), password: str(fd, "password") }, { ip: await clientIp() });
    // Zwei-Faktor-Anmeldung: erst den Code aus der E-Mail abfragen
    if ("challenge" in s) return `/login/code?c=${encodeURIComponent(s.challenge)}&next=${encodeURIComponent(safeInternalPath(next, ""))}`;
    await setSessionCookie(s.token, s.expiresAt);
    // Nur interne Pfade als Rücksprungziel (kein Open Redirect).
    return safeInternalPath(next, "/dashboard");
  });
}

export async function verifyLoginCodeAction(fd: FormData) {
  const c = str(fd, "c");
  const next = str(fd, "next");
  await runAction(`/login/code?c=${encodeURIComponent(c)}&next=${encodeURIComponent(next)}`, async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`login-code:ip:${ip}`, 30, 15);
    const s = await verifyLoginCode(c, str(fd, "code"));
    await setSessionCookie(s.token, s.expiresAt);
    return safeInternalPath(next, "/dashboard");
  });
}

export async function setTwoFactorAction(fd: FormData) {
  const back = safeInternalPath(str(fd, "back"), "/dashboard");
  await runAction(back, async () => {
    const actor = await getActor();
    if (!actor) throw invalid("Bitte melden Sie sich an.");
    const on = str(fd, "on") === "1";
    await setTwoFactorEmail(actor.userId, on);
    return withParam(back, "ok", on ? "Anmeldung mit E-Mail-Code ist eingeschaltet." : "Anmeldung mit E-Mail-Code ist ausgeschaltet.");
  });
}

export async function requestPasswordResetAction(fd: FormData) {
  await runAction("/passwort-vergessen", async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`reset:ip:${ip}`, 10, 60);
    await requestPasswordReset({ email: str(fd, "email") });
    return withParam("/passwort-vergessen", "ok", "Falls ein Konto mit dieser E-Mail existiert, haben wir einen Link zum Zurücksetzen geschickt.");
  });
}

export async function resetPasswordAction(token: string, fd: FormData) {
  await runAction(`/passwort-zuruecksetzen/${token}`, async () => {
    if (str(fd, "password") !== str(fd, "password2")) throw invalid("Die Passwörter stimmen nicht überein.");
    await resetPassword(token, { password: str(fd, "password") });
    return withParam("/login", "ok", "Passwort geändert. Bitte melden Sie sich neu an.");
  });
}

export async function confirmEmailAction(token: string) {
  await runAction(`/email-bestaetigen/${token}`, async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`verify:ip:${ip}`, 30, 60);
    await confirmEmail(token);
    return withParam((await getSession()) ? "/dashboard" : "/login", "ok", "E-Mail-Adresse bestätigt.");
  });
}

export async function resendVerificationAction() {
  await runAction("/dashboard", async () => {
    const actor = await getActor();
    if (!actor) throw invalid("Bitte melden Sie sich an.");
    await sendEmailVerification(actor.userId);
    return withParam("/dashboard", "ok", "Wir haben Ihnen einen neuen Link geschickt.");
  });
}

export async function deleteAccountAction(fd: FormData) {
  await runAction("/konto", async () => {
    await deleteAccount(await getActor(), { password: str(fd, "password") });
    await clearSessionCookie();
    return withParam("/login", "ok", "Ihr Konto wurde gelöscht.");
  });
}

export async function logoutAction() {
  const token = await getSessionToken();
  if (token) await invalidateSession(token);
  await clearSessionCookie();
  redirect("/login");
}

export async function switchOrgAction(fd: FormData) {
  await runAction("/dashboard", async () => {
    const session = await getSession();
    if (!session) throw new AppError("UNAUTHENTICATED", "");
    await switchActiveOrganization(session.id, session.userId, str(fd, "orgId"));
  });
}

// ---------- Einladungen ----------

export async function acceptInvitationAction(token: string) {
  await runAction(`/invite/${token}`, async () => {
    const actor = await getActor();
    const orgId = await acceptInvitation(actor, token);
    const session = await getSession();
    if (session) await switchActiveOrganization(session.id, session.userId, orgId);
    return withParam("/dashboard", "ok", "Sie sind der Organisation beigetreten.");
  });
}

export async function registerViaInvitationAction(token: string, fd: FormData) {
  await runAction(`/invite/${token}`, async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`invite-register:ip:${ip}`, 10, 60);
    const { user, organizationId } = await registerViaInvitation(token, {
      name: str(fd, "name"),
      password: str(fd, "password"),
    });
    await sendEmailVerification(user.id);
    const s = await createSession(user.id, organizationId);
    await setSessionCookie(s.token, s.expiresAt);
    return "/dashboard";
  });
}

// ---------- Organisation ----------

export async function updateProfileAction(fd: FormData) {
  await runAction("/organization", async () => {
    await updateOrganizationProfile(await getActor(), formObject(fd, ORG_FIELDS));
    return withParam("/organization", "ok", "Unternehmensdaten gespeichert.");
  });
}

export async function updateTransportProfileAction(fd: FormData) {
  await runAction("/organization", async () => {
    const fleet = str(fd, "fleetSize").trim();
    await updateTransportProfile(await getActor(), {
      concessionNumber: str(fd, "concessionNumber"),
      vehicleCategories: fd.getAll("vehicleCategories").map(String),
      declaredRegions: str(fd, "declaredRegions").split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
      fleetSize: fleet ? Number(fleet) : undefined,
    });
    return withParam("/organization", "ok", "Beförderungsdaten gespeichert.");
  });
}

export async function requestCapabilityAction(fd: FormData) {
  await runAction("/organization", async () => {
    await requestCapabilityReview(await getActor(), str(fd, "capability") as Capability);
    return withParam("/organization", "ok", "Prüfung beantragt.");
  });
}

// ---------- Team ----------

export async function inviteMemberAction(fd: FormData) {
  await runAction("/organization/members", async () => {
    const { token } = await inviteMember(await getActor(), { email: str(fd, "email"), role: str(fd, "role") });
    // MVP ohne E-Mail-Versand: Link einmalig anzeigen.
    return withParam("/organization/members", "invite", token);
  });
}

export async function revokeInvitationAction(fd: FormData) {
  await runAction("/organization/members", async () => {
    await revokeInvitation(await getActor(), str(fd, "invitationId"));
  });
}

export async function changeRoleAction(fd: FormData) {
  await runAction("/organization/members", async () => {
    await changeMemberRole(await getActor(), str(fd, "membershipId"), str(fd, "role"));
    return withParam("/organization/members", "ok", "Rolle geändert.");
  });
}

export async function removeMemberAction(fd: FormData) {
  await runAction("/organization/members", async () => {
    await removeMember(await getActor(), str(fd, "membershipId"));
    return withParam("/organization/members", "ok", "Mitglied entfernt.");
  });
}

// ---------- Nachweise ----------

export async function uploadDocumentAction(fd: FormData) {
  await runAction("/organization/documents", async () => {
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) throw invalid("Bitte eine Datei auswählen.");
    await uploadDocument(
      await getActor(),
      { type: str(fd, "type"), title: str(fd, "title"), validUntil: str(fd, "validUntil") || undefined },
      { name: file.name, mimeType: file.type, bytes: new Uint8Array(await file.arrayBuffer()) },
    );
    return withParam("/organization/documents", "ok", "Dokument hochgeladen.");
  });
}

export async function deleteDocumentAction(fd: FormData) {
  await runAction("/organization/documents", async () => {
    await deleteDocument(await getActor(), str(fd, "documentId"));
  });
}

// ---------- Administration ----------

export async function adminReviewCapabilityAction(fd: FormData) {
  const orgId = str(fd, "orgId");
  await runAction(`/admin/organizations/${orgId}`, async () => {
    await adminReviewCapability(await getActor(), orgId, str(fd, "capability") as Capability, {
      status: str(fd, "status"),
      note: str(fd, "note") || undefined,
    });
  });
}

export async function adminReviewDocumentAction(fd: FormData) {
  const orgId = str(fd, "orgId");
  await runAction(`/admin/organizations/${orgId}`, async () => {
    await adminReviewDocument(await getActor(), str(fd, "documentId"), {
      status: str(fd, "status"),
      note: str(fd, "note") || undefined,
    });
  });
}

export async function adminSetOrgStatusAction(fd: FormData) {
  const orgId = str(fd, "orgId");
  await runAction(`/admin/organizations/${orgId}`, async () => {
    await adminSetOrganizationStatus(await getActor(), orgId, str(fd, "status") as never, str(fd, "note") || undefined);
  });
}

export async function adminSetOrgPlanAction(fd: FormData) {
  const orgId = str(fd, "orgId");
  await runAction(`/admin/organizations/${orgId}`, async () => {
    await adminSetOrganizationPlan(await getActor(), orgId, {
      plan: str(fd, "plan"),
      freeUntil: str(fd, "freeUntil"),
      note: str(fd, "note"),
    });
    return withParam(`/admin/organizations/${orgId}`, "ok", "Tarif gespeichert.");
  });
}


// ---------- Börse ----------

function localDate(fd: FormData, k: string) {
  const v = str(fd, k);
  if (!v) return "";
  const d = fromLocalInput(v);
  return d ? d.toISOString() : "invalid";
}

function cents(fd: FormData, k: string) {
  const c = parseEuroToCents(str(fd, k));
  return c == null ? "" : Number.isNaN(c) ? "invalid" : c;
}

/** Angaben aus dem Auftragsformular (Einstellen und Bearbeiten). */
function orderInput(fd: FormData) {
  const byPlane = str(fd, "byPlane") === "yes";
  return {
    ...formObject(fd, [
      "kind", "pickupPlaceId", "dropoffPlaceId", "pickupAddress", "dropoffAddress", "pickupWindowMinutes", "passengers",
      "luggage", "skiEquipment", "specialLuggage", "vehicleCategory", "childSeats", "requirements",
      "pickupNotes", "priceMode", "handoffSharePercent", "bookingTerms", "cancellationTerms", "clientReference", "passengerName", "passengerPhone",
    ]),
    pickupAt: localDate(fd, "pickupAt"),
    flightNumber: byPlane ? str(fd, "flightNumber") : "",
    flightArrivalAt: byPlane ? localDate(fd, "flightArrivalAt") : "",
    quoteDeadline: localDate(fd, "quoteDeadline"),
    priceCents: cents(fd, "price"),
  };
}

export async function createTransferRequestAction(fd: FormData) {
  await runAction("/boerse/neu", async () => {
    const all = await createTransferSeries(await getActor(), {
      ...orderInput(fd),
      ...formObject(fd, ["repeat", "repeatCount"]),
      visibility: str(fd, "visibility"),
      audience: str(fd, "audience"),
      escalateAfterMinutes: str(fd, "escalateAfterMinutes"),
      invitedOrgIds: fd.getAll("invitedOrgIds").slice(0, 21).map(String),
    });
    if (all.length > 1) return withParam("/boerse?view=meine", "ok", "Serie veröffentlicht. Jede Fahrt steht hier als eigener Auftrag.");
    const req = all[0];
    return withParam(`/boerse/auftrag/${req.id}`, "ok", req.visibility === "INVITED" ? "Anfrage an die ausgewählten Unternehmen geschickt." : "Auftrag veröffentlicht.");
  });
}

/** Bestellung ohne Anmeldung über den festen Link eines Unternehmens. */
export async function orderViaLinkAction(token: string, fd: FormData) {
  await runAction(`/bestellen/${token}`, async () => {
    const ip = await clientIp();
    if (ip) await rateLimit(`orderlink:ip:${ip}`, 20, 60);
    const ref = await orderViaLink(token, {
      ...formObject(fd, ["direction", "placeId", "address", "passengers", "luggage", "skiEquipment", "childSeats", "flightNumber", "passengerName", "passengerPhone", "clientReference", "pickupNotes"]),
      pickupAt: localDate(fd, "pickupAt"),
      priceCents: cents(fd, "price"),
    });
    return withParam(`/bestellen/${token}`, "ref", ref);
  });
}

export async function createOrderLinkAction(fd: FormData) {
  await runAction("/organization/bestelllinks", async () => {
    await createOrderLink(await getActor(), formObject(fd, ["label", "placeId", "address", "email", "audience"]));
    return withParam("/organization/bestelllinks", "ok", "Bestelllink angelegt.");
  });
}

export async function revokeOrderLinkAction(fd: FormData) {
  await runAction("/organization/bestelllinks", async () => {
    await revokeOrderLink(await getActor(), str(fd, "id"));
    return withParam("/organization/bestelllinks", "ok", "Der Bestelllink nimmt keine Bestellungen mehr an.");
  });
}

export async function updateTransferRequestAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}/bearbeiten`, async () => {
    const { changed, droppedQuotes } = await updateTransferRequest(await getActor(), id, orderInput(fd), Number(str(fd, "revision")));
    return withParam(`/boerse/auftrag/${id}`, "ok", droppedQuotes ? "Auftrag geändert. Bisherige Angebote gelten nicht mehr, die Anbieter sind informiert." : changed.length ? "Auftrag geändert." : "Gespeichert.");
  });
}

/** Merken ohne Seitenwechsel: die Liste bleibt an ihrer Stelle stehen. */
export async function setRequestSavedAction(fd: FormData) {
  try {
    await setRequestSaved(await getActor(), str(fd, "requestId"), str(fd, "saved") === "1");
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    redirect(e.code === "UNAUTHENTICATED" ? "/login" : withParam("/boerse", "error", e.message));
  }
  revalidatePath("/boerse", "layout");
}

export async function sendMessageAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await sendMessage(await getActor(), id, { body: str(fd, "body"), threadOrgId: str(fd, "threadOrgId") || undefined });
    return withParam(`/boerse/auftrag/${id}`, "ok", "Nachricht gesendet.") + "#nachrichten";
  });
}

export async function markNotificationsReadAction() {
  await markNotificationsRead(await getActor());
  revalidatePath("/", "layout");
}

export async function updateJobAlertsAction(fd: FormData) {
  await runAction("/organization", async () => {
    await updateJobAlerts(await getActor(), { mailNewJobs: fd.get("mailNewJobs") === "on" });
    return withParam("/organization", "ok", "Benachrichtigungen gespeichert.");
  });
}

export async function addLocationAction(fd: FormData) {
  await runAction("/organization", async () => {
    await addLocation(await getActor(), str(fd, "placeId"));
    return withParam("/organization", "ok", "Standort gespeichert.") + "#standorte";
  });
}

export async function removeLocationAction(fd: FormData) {
  await runAction("/organization", async () => {
    await removeLocation(await getActor(), str(fd, "id"));
  });
}

export async function addJobAlertAction(fd: FormData) {
  // Aus der Börse heraus („Suche speichern“) zurück in die Börse, sonst zum Unternehmen
  const back = str(fd, "back").startsWith("/boerse") ? str(fd, "back") : "/organization";
  await runAction(back, async () => {
    await addJobAlert(await getActor(), { from: str(fd, "from"), to: str(fd, "to") });
    return withParam(back, "ok", "Strecke gespeichert. Neue Aufträge dafür melden wir Ihnen.");
  });
}

export async function removeJobAlertAction(fd: FormData) {
  await runAction("/organization", async () => {
    await removeJobAlert(await getActor(), str(fd, "id"));
  });
}

export async function takeOwnRequestAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await takeOwnRequest(await getActor(), id, { vehicleId: str(fd, "vehicleId") || undefined });
    return withParam(`/boerse/auftrag/${id}`, "ok", "Auftrag für den eigenen Betrieb übernommen.");
  });
}

export async function advanceAudienceAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await advanceAudience(await getActor(), id);
    return withParam(`/boerse/auftrag/${id}`, "ok", "Auftrag an die nächste Stufe weitergegeben.");
  });
}

export async function setEscalationAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await setEscalation(await getActor(), id, str(fd, "escalateAfterMinutes"));
    return withParam(`/boerse/auftrag/${id}`, "ok", "Frist für die Weitergabe gespeichert.");
  });
}

export async function updateEscalationDefaultAction(fd: FormData) {
  await runAction("/organization", async () => {
    await updateEscalationDefault(await getActor(), str(fd, "escalateDefaultMinutes"));
    return withParam("/organization", "ok", "Frist für die Weitergabe gespeichert.");
  });
}

export async function addPartnerAction(fd: FormData) {
  const back = str(fd, "back") === "/boerse/firmen" ? "/boerse/firmen" : "/organization";
  await runAction(back, async () => {
    await addPartner(await getActor(), str(fd, "partnerOrgId"));
    return withParam(back, "ok", "Partner hinzugefügt.");
  });
}

export async function blockOrgAction(fd: FormData) {
  await runAction("/organization", async () => {
    await blockOrg(await getActor(), str(fd, "partnerOrgId"));
    return withParam("/organization", "ok", "Unternehmen gesperrt.");
  });
}

export async function unblockOrgAction(fd: FormData) {
  await runAction("/organization", async () => {
    await unblockOrg(await getActor(), str(fd, "partnerOrgId"));
    return withParam("/organization", "ok", "Sperre aufgehoben.");
  });
}

export async function removePartnerAction(fd: FormData) {
  await runAction("/organization", async () => {
    await removePartner(await getActor(), str(fd, "partnerOrgId"));
    return withParam("/organization", "ok", "Partner entfernt.");
  });
}

export async function cancelTransferRequestAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await cancelTransferRequest(await getActor(), id);
    return withParam(`/boerse/auftrag/${id}`, "ok", "Auftrag zurückgezogen.");
  });
}

export async function takeFixedPriceAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await takeFixedPriceRequest(await getActor(), id, { vehicleId: str(fd, "vehicleId") || undefined, revision: Number(str(fd, "revision")) });
    return withParam(`/boerse/auftrag/${id}`, "ok", "Auftrag verbindlich übernommen.");
  });
}

export async function submitQuoteAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await submitQuote(await getActor(), id, {
      amountCents: cents(fd, "amount"),
      vehicleCategory: str(fd, "vehicleCategory"),
      message: str(fd, "message"),
      validUntil: localDate(fd, "validUntil") || undefined,
    }, Number(str(fd, "revision")));
    return withParam(`/boerse/auftrag/${id}`, "ok", "Angebot abgegeben.");
  });
}

export async function withdrawQuoteAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await withdrawQuote(await getActor(), str(fd, "quoteId"));
  });
}

export async function acceptQuoteAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await acceptQuote(await getActor(), str(fd, "quoteId"), Number(str(fd, "amountCents")));
    return withParam(`/boerse/auftrag/${id}`, "ok", "Angebot angenommen. Die Buchung ist verbindlich.");
  });
}

export async function rejectQuoteAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await rejectQuote(await getActor(), str(fd, "quoteId"));
  });
}

export async function bookingTransitionAction(fd: FormData) {
  const id = str(fd, "requestId");
  const bookingId = str(fd, "bookingId");
  const note = str(fd, "note");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    const actor = await getActor();
    switch (str(fd, "to")) {
      case "start": await startTrip(actor, bookingId); break;
      case "complete": await completeTrip(actor, bookingId, note); break;
      case "cancel": await cancelBooking(actor, bookingId, note); break;
      case "dispute": await disputeBooking(actor, bookingId, note); break;
      case "return": await returnBooking(actor, bookingId, note); break;
      case "no_show": await reportNoShow(actor, bookingId, note); break;
      case "statement": await addBookingStatement(actor, bookingId, note); break;
      default: throw invalid("Unbekannte Aktion.");
    }
  });
}

export async function rateBookingAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    const scores = Object.fromEntries(["communication", "punctuality", "passengerCare", "fairness", "payment"].map((k) => [k, str(fd, k) || undefined]));
    await rateBooking(await getActor(), str(fd, "bookingId"), { ...scores, comment: str(fd, "comment") });
    return withParam(`/boerse/auftrag/${id}`, "ok", "Danke für Ihre Bewertung.");
  });
}

export async function replyRatingAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await replyToRating(await getActor(), str(fd, "ratingId"), str(fd, "reply"));
  });
}

export async function reportRatingAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await reportRating(await getActor(), str(fd, "ratingId"), str(fd, "reason"));
    return withParam(`/boerse/auftrag/${id}`, "ok", "Danke, die Meldung wird geprüft.");
  });
}

export async function adminResolveRatingReportAction(fd: FormData) {
  await runAction("/admin/bewertungen", async () => {
    await adminResolveRatingReport(await getActor(), str(fd, "reportId"), str(fd, "hide") === "1");
  });
}

export async function uploadBookingDocumentAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) throw invalid("Bitte eine Datei auswählen.");
    await uploadBookingDocument(await getActor(), str(fd, "bookingId"), str(fd, "title") || file.name, {
      name: file.name,
      mimeType: file.type,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
    return withParam(`/boerse/auftrag/${id}`, "ok", "Dokument hochgeladen.");
  });
}

// ---------- Ausschreibungen ----------

export async function createTenderAction(fd: FormData) {
  await runAction("/boerse/ausschreibung/neu", async () => {
    const tender = await createTender(await getActor(), {
      ...formObject(fd, ["pickupPlaceId", "dropoffPlaceId", "dateFrom", "dateTo", "estimatedTrips", "passengers", "vehicleCategory", "notes", "bidDeadline"]),
      bothDirections: fd.get("bothDirections") === "on",
    });
    return withParam(`/boerse/ausschreibung/${tender.id}`, "ok", "Ausschreibung veröffentlicht.");
  });
}

export async function submitTenderBidAction(fd: FormData) {
  const id = str(fd, "tenderId");
  await runAction(`/boerse/ausschreibung/${id}`, async () => {
    await submitTenderBid(await getActor(), id, { pricePerTripCents: cents(fd, "price"), message: str(fd, "message") });
    return withParam(`/boerse/ausschreibung/${id}`, "ok", "Angebot abgegeben.");
  });
}

export async function withdrawTenderBidAction(fd: FormData) {
  const id = str(fd, "tenderId");
  await runAction(`/boerse/ausschreibung/${id}`, async () => {
    await withdrawTenderBid(await getActor(), id);
  });
}

export async function awardTenderAction(fd: FormData) {
  const id = str(fd, "tenderId");
  await runAction(`/boerse/ausschreibung/${id}`, async () => {
    await awardTender(await getActor(), str(fd, "bidId"));
    return withParam(`/boerse/ausschreibung/${id}`, "ok", "Zuschlag erteilt. Der Betrieb wurde benachrichtigt.");
  });
}

export async function closeTenderAction(fd: FormData) {
  const id = str(fd, "tenderId");
  await runAction(`/boerse/ausschreibung/${id}`, async () => {
    await closeTender(await getActor(), id);
  });
}

// ---------- Disposition und Fahrer ----------

export async function assignBookingAction(fd: FormData) {
  await runAction("/flotte/live", async () => {
    await assignBooking(await getActor(), str(fd, "bookingId"), formObject(fd, ["driverId", "vehicleId"]));
    return withParam("/flotte/live", "ok", "Zuweisung gespeichert.") + "#disposition";
  });
}

export async function startShiftAction(fd: FormData) {
  await runAction("/fahrer", async () => {
    await startShift(await getActor(), { vehicleId: str(fd, "vehicleId"), consent: fd.get("consent") === "on" });
  });
}

export async function endShiftAction() {
  await runAction("/fahrer", async () => {
    await endShift(await getActor());
  });
}

export async function reportNoShowAction(fd: FormData) {
  await runAction("/fahrer", async () => {
    await reportNoShow(await getActor(), str(fd, "bookingId"));
    return withParam("/fahrer", "ok", "No-Show gemeldet.");
  });
}

export async function advanceTripAction(fd: FormData) {
  await runAction("/fahrer", async () => {
    await advanceTrip(await getActor(), str(fd, "bookingId"), str(fd, "step"));
  });
}

// ---------- Flotte und Kapazitäten ----------

export async function createVehicleAction(fd: FormData) {
  await runAction("/flotte", async () => {
    await createVehicle(await getActor(), formObject(fd, ["label", "category", "licensePlate", "seats", "luggage", "skiCapacity"]));
    return withParam("/flotte", "ok", "Fahrzeug angelegt.");
  });
}

export async function setVehicleActiveAction(fd: FormData) {
  await runAction("/flotte", async () => {
    await setVehicleActive(await getActor(), str(fd, "vehicleId"), str(fd, "active") === "1");
  });
}

export async function publishCapacityAction(fd: FormData) {
  await runAction("/flotte", async () => {
    await publishCapacity(await getActor(), {
      ...formObject(fd, ["vehicleId", "fromPlaceId", "toPlaceId", "maxDetourMinutes", "maxWaitMinutes", "note"]),
      // Ohne Fahrzeug aus der Flotte: Kategorie und Plätze direkt angeben
      ...Object.fromEntries(["vehicleCategory", "seats", "luggage"].map((k) => [k, str(fd, k) || undefined])),
      availableFrom: localDate(fd, "availableFrom"),
      availableUntil: localDate(fd, "availableUntil"),
    });
    return withParam("/boerse?view=rueckfahrten", "ok", "Fahrt veröffentlicht. Sie ist noch als unverbindlich markiert.");
  });
}

export async function setCapacityStatusAction(fd: FormData) {
  await runAction("/boerse?view=rueckfahrten", async () => {
    await setCapacityStatus(await getActor(), str(fd, "offerId"), str(fd, "status") === "CONFIRMED" ? "CONFIRMED" : "WITHDRAWN");
  });
}

// ---------- Gezielte Anfragen ----------

export async function inviteProvidersAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await inviteProviders(await getActor(), id, fd.getAll("invitedOrgIds").slice(0, 21).map(String));
    return withParam(`/boerse/auftrag/${id}`, "ok", "Weitere Unternehmen angefragt.");
  });
}

export async function openToMarketAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await openRequestToMarket(await getActor(), id);
    return withParam(`/boerse/auftrag/${id}`, "ok", "Auftrag für die ganze Börse freigegeben.");
  });
}

export async function declineInvitationAction(fd: FormData) {
  const id = str(fd, "requestId");
  await runAction(`/boerse/auftrag/${id}`, async () => {
    await declineInvitation(await getActor(), id, str(fd, "note"));
    return withParam("/boerse?view=anfragen", "ok", "Anfrage abgelehnt.");
  });
}
