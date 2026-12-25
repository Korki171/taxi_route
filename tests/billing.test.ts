import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { billingMonth, csvLine, monthlyBilling } from "@/server/services/billing";
import { completeTrip, createTransferRequest, requestTemplate, takeFixedPriceRequest } from "@/server/services/marketplace";
import { listConversations, sendMessage } from "@/server/services/messages";
import { addMember, requestInput, verifiedAgency, verifiedTaxi } from "./helpers";

describe("Abrechnung", () => {
  it("Monatsgrenzen gelten in Wiener Zeit, auch über den Jahreswechsel", () => {
    const m = billingMonth("2026-12");
    expect(m).toMatchObject({ prev: "2026-11", next: "2027-01" });
    expect(m.from.toISOString()).toBe("2026-11-30T23:00:00.000Z");
    expect(m.to.toISOString()).toBe("2026-12-31T23:00:00.000Z");
    expect(billingMonth("2026-13", new Date("2026-07-31T22:30:00Z")).month).toBe("2026-08");
  });

  it("CSV: Trennzeichen maskiert, Formeln entschärft", () => {
    expect(csvLine(["Taxi; Tirol", 'A "B"', "=1+1", "12,50"])).toBe(`"Taxi; Tirol";"A ""B""";'=1+1;12,50`);
  });

  it("zeigt beiden Seiten dieselben abgeschlossenen Fahrten, die Referenz nur dem Auftraggeber", async () => {
    const poster = await verifiedTaxi("Taxi Abgeber");
    const taker = await verifiedTaxi("Taxi Nehmer");
    const other = await verifiedTaxi("Taxi Fremd");
    const a = await createTransferRequest(poster.actor, requestInput({ priceMode: "FIXED", priceCents: 20000, handoffSharePercent: 10 }));
    const b = await createTransferRequest(poster.actor, requestInput({ priceMode: "FIXED", priceCents: 30000 }));
    const done = await takeFixedPriceRequest(taker.actor, a.id);
    await takeFixedPriceRequest(taker.actor, b.id); // noch nicht gefahren
    await completeTrip(taker.actor, done.id);
    const month = billingMonth(undefined, a.pickupAt).month;

    const t = await monthlyBilling(taker.actor, month);
    expect(t).toMatchObject({ trips: 1, takenCents: 18000, handedCents: 0 });
    expect(t.partners[0]).toMatchObject({ name: "Taxi Abgeber" });
    expect(t.partners[0].trips[0]).toMatchObject({ side: "taken", priceCents: 20000, shareCents: 2000, driverCents: 18000, reference: null });

    const p = await monthlyBilling(poster.actor, month);
    expect(p).toMatchObject({ trips: 1, takenCents: 0, handedCents: 18000 });
    expect(p.partners[0].trips[0]).toMatchObject({ side: "handed", reference: "RB-4711" });

    expect((await monthlyBilling(other.actor, month)).trips).toBe(0);
    const driver = await addMember(taker.org.id, "DRIVER");
    await expect(monthlyBilling(driver.actor, month)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("Gespräche und Vorlage", () => {
  it("listet je Gegenüber die letzte Nachricht, unbeantwortete zuerst, und nur Aufträge, die man öffnen darf", async () => {
    const agency = await verifiedAgency("Reisebüro A");
    const taxi = await verifiedTaxi("Taxi B");
    const other = await verifiedTaxi("Taxi C");
    const req = await createTransferRequest(agency.actor, requestInput({ priceMode: "FIXED" }));
    await sendMessage(other.actor, req.id, { body: "Wie viel Gepäck?" });
    await sendMessage(taxi.actor, req.id, { body: "Kindersitz?" });
    await sendMessage(agency.actor, req.id, { body: "Ja, einer", threadOrgId: taxi.org.id });

    expect((await listConversations(agency.actor)).map((c) => [c.withName, c.body, c.waiting])).toEqual([["Taxi C", "Wie viel Gepäck?", true], ["Taxi B", "Ja, einer", false]]);
    expect((await listConversations(taxi.actor)).map((c) => [c.withName, c.body, c.waiting])).toEqual([["Reisebüro A", "Ja, einer", true]]);

    await takeFixedPriceRequest(taxi.actor, req.id);
    expect(await listConversations(other.actor)).toEqual([]);
    expect(await listConversations(taxi.actor)).toHaveLength(1);
  });

  it("gesperrte Unternehmen sehen das Gespräch nicht mehr", async () => {
    const agency = await verifiedAgency();
    const taxi = await verifiedTaxi();
    const req = await createTransferRequest(agency.actor, requestInput({ priceMode: "FIXED" }));
    await sendMessage(taxi.actor, req.id, { body: "Hallo" });
    await db.orgBlock.create({ data: { orgId: agency.org.id, blockedOrgId: taxi.org.id } });
    expect(await listConversations(taxi.actor)).toEqual([]);
  });

  it("Vorlage: nur eigene Aufträge, ohne Zeiten, Fahrgast und Referenz; Rückfahrt dreht die Strecke um", async () => {
    const a = await verifiedTaxi();
    const b = await verifiedTaxi();
    const req = await createTransferRequest(a.actor, requestInput({ pickupNotes: "Namensschild" }));
    const same = await requestTemplate(a.actor, req.id);
    expect(same).toMatchObject({ pickupPlaceId: "innsbruck", dropoffPlaceId: "muc", passengers: 3, flightNumber: "LH2471" });
    for (const k of ["pickupAt", "flightArrivalAt", "clientReference", "quoteDeadline"]) expect(same).not.toHaveProperty(k);
    expect(await requestTemplate(a.actor, req.id, true)).toMatchObject({ pickupPlaceId: "muc", dropoffPlaceId: "innsbruck", pickupAddress: null, dropoffAddress: "Maria-Theresien-Straße 1, 6020 Innsbruck", flightNumber: null, pickupNotes: null });
    expect(await requestTemplate(b.actor, req.id)).toBeNull();
  });
});
