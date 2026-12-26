import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { sentEmails } from "@/server/email";
import { returnBooking } from "@/server/services/booking-extras";
import { cancelTransferRequest, getTransferRequest, listOwnRequests, takeFixedPriceRequest } from "@/server/services/marketplace";
import { createOrderLink, listOrderLinks, openOrderLink, orderViaLink, revokeOrderLink } from "@/server/services/order-links";
import { addMember, inHours, register, verifiedAgency, verifiedTaxi } from "./helpers";

const link = (over = {}) => ({ label: "Hotel Post, Rezeption", placeId: "seefeld", address: "Dorfplatz 1, 6100 Seefeld", email: "rezeption@hotel-post.example", audience: "MARKET", ...over });
const order = (over = {}) => ({ direction: "FROM", placeId: "muc", address: "Terminal 2", pickupAt: inHours(48).toISOString(), passengers: "3", passengerName: "Familie Gruber", passengerPhone: "+43 660 1234567", priceCents: 24000, ...over });
const mailsTo = (to: string) => sentEmails.filter((m) => m.to === to);
const RECEPTION = "rezeption@hotel-post.example";

describe("Bestelllink", () => {
  beforeEach(() => { sentEmails.length = 0; });

  it("Bestellung ohne Konto landet als Auftrag des Unternehmens in der Börse, Bestätigungen gehen an die Rezeption", async () => {
    const owner = await verifiedAgency("Hotel Post GmbH");
    const taxi = await verifiedTaxi("Taxi Nehmer");
    const l = await createOrderLink(owner.actor, link());
    expect(l.token).toMatch(/^[a-f0-9]{32}$/);

    const ref = await orderViaLink(l.token, order());
    const req = await db.transferRequest.findFirstOrThrow({ where: { orderLinkId: l.id }, include: { passengersContact: true } });
    expect(ref).toBe(`TR-${String(req.number).padStart(6, "0")}`);
    expect(req).toMatchObject({ requesterOrgId: owner.org.id, pickupPlaceId: "seefeld", pickupAddress: "Dorfplatz 1, 6100 Seefeld", dropoffPlaceId: "muc", dropoffAddress: "Terminal 2", kind: "AIRPORT", priceMode: "FIXED", priceCents: 24000, audience: "MARKET" });
    expect(req.passengersContact[0]).toMatchObject({ name: "Familie Gruber" });

    // Fremde sehen in der Börse weder Fahrgast noch Rezeption
    const seen = await getTransferRequest(taxi.actor, req.id);
    expect(JSON.stringify(seen.contacts)).toBe("[]");

    expect(mailsTo(RECEPTION).map((m) => m.subject)).toEqual([`Transferborsa: Bestellung ${ref} eingegangen`]);
    expect(mailsTo(RECEPTION)[0].text).not.toContain("/boerse/");
    expect(mailsTo(owner.org.email).some((m) => m.subject.includes(`Bestellung ${ref} über Hotel Post, Rezeption`))).toBe(true);

    const booking = await takeFixedPriceRequest(taxi.actor, req.id);
    const { trackToken } = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    const confirmed = mailsTo(RECEPTION).at(-1)!;
    expect(confirmed.subject).toContain("ist bestätigt");
    expect(confirmed.text).toContain("Taxi Nehmer");
    expect(confirmed.text).toContain(`/t/${trackToken}`);
    // Preis und Fahrgastdaten stehen nie in der E-Mail an die Rezeption
    for (const m of mailsTo(RECEPTION)) for (const secret of ["240", "Gruber", "660 1234567"]) expect(m.text).not.toContain(secret);

    await returnBooking(taxi.actor, booking.id, "Fahrzeug defekt");
    expect(mailsTo(RECEPTION).at(-1)!.subject).toContain("ist wieder offen");
    await cancelTransferRequest(owner.actor, req.id);
    expect(mailsTo(RECEPTION).at(-1)!.subject).toContain("wurde storniert");
  });

  it("Ankunft dreht die Strecke um; ohne Preis werden Angebote eingeholt", async () => {
    const owner = await verifiedAgency();
    const l = await createOrderLink(owner.actor, link());
    await orderViaLink(l.token, order({ direction: "TO", priceCents: "" }));
    expect(await db.transferRequest.findFirstOrThrow({ where: { orderLinkId: l.id } })).toMatchObject({ pickupPlaceId: "muc", dropoffPlaceId: "seefeld", dropoffAddress: "Dorfplatz 1, 6100 Seefeld", priceMode: "NEGOTIABLE", priceCents: null });
  });

  it("nimmt aus dem Formular nur die vorgesehenen Angaben an", async () => {
    const owner = await verifiedTaxi();
    const l = await createOrderLink(owner.actor, link({ audience: "OWN" }));
    await orderViaLink(l.token, order({ audience: "MARKET", visibility: "INVITED", handoffSharePercent: 15, repeat: "DAILY", repeatCount: 20, email: "fremd@example.com", requesterOrgId: "x" }));
    const all = await db.transferRequest.findMany({ where: { orderLinkId: l.id } });
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ audience: "OWN", visibility: "MARKET", handoffSharePercent: 0, requesterOrgId: owner.org.id });
    expect(mailsTo("fremd@example.com")).toEqual([]);

    await expect(orderViaLink(l.token, order({ pickupAt: inHours(-1).toISOString() }))).rejects.toThrow("Vergangenheit");
    await expect(orderViaLink(l.token, order({ placeId: "seefeld" }))).rejects.toThrow("unterscheiden");
    await expect(orderViaLink(l.token, order({ passengerName: "" }))).rejects.toThrow("Namen des Fahrgasts");
    await expect(orderViaLink(l.token, order({ priceCents: "invalid" }))).rejects.toThrow();
  });

  it("falscher, abgeschalteter oder gesperrter Link nimmt nichts an", async () => {
    const owner = await verifiedAgency();
    const l = await createOrderLink(owner.actor, link());
    for (const bad of ["0".repeat(32), "../etc", ""]) await expect(orderViaLink(bad, order())).rejects.toThrow("nicht mehr gültig");

    await db.organization.update({ where: { id: owner.org.id }, data: { status: "SUSPENDED" } });
    expect(await openOrderLink(l.token)).toBeNull();
    await db.organization.update({ where: { id: owner.org.id }, data: { status: "ACTIVE" } });
    expect(await openOrderLink(l.token)).not.toBeNull();

    await revokeOrderLink(owner.actor, l.id);
    await expect(orderViaLink(l.token, order())).rejects.toThrow("nicht mehr gültig");
    expect(await listOrderLinks(owner.actor)).toEqual([]);
    expect(await db.transferRequest.count({ where: { orderLinkId: l.id } })).toBe(0);
  });

  it("nur Inhaber und Verwaltung des freigeschalteten Unternehmens verwalten Links", async () => {
    const owner = await verifiedAgency();
    const other = await verifiedAgency();
    const l = await createOrderLink(owner.actor, link());
    expect(await listOrderLinks(other.actor)).toEqual([]);
    await expect(revokeOrderLink(other.actor, l.id)).rejects.toThrow();
    const booker = await addMember(owner.org.id, "BOOKER");
    await expect(createOrderLink(booker.actor, link())).rejects.toThrow("Rolle");
    const fresh = await register("TRANSPORT_COMPANY");
    await db.organizationCapability.deleteMany({ where: { organizationId: fresh.org.id } });
    fresh.actor.org.capabilities = {};
    await expect(createOrderLink(fresh.actor, link())).rejects.toThrow();
    await expect(createOrderLink(owner.actor, link({ audience: "PARTNERS" }))).rejects.toThrow("keine Partner");
    expect(await openOrderLink(l.token)).not.toBeNull();
  });

  it("höchstens 30 Bestellungen je Stunde und Link", async () => {
    const owner = await verifiedAgency();
    const l = await createOrderLink(owner.actor, link());
    await db.rateLimitHit.createMany({ data: Array.from({ length: 30 }, () => ({ key: `orderlink:${l.id}` })) });
    await expect(orderViaLink(l.token, order())).rejects.toThrow("Zu viele Versuche");
    expect(await db.transferRequest.count({ where: { orderLinkId: l.id } })).toBe(0);
  });
});
