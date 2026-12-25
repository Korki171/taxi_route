import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  acceptQuote,
  createTransferRequest,
  getTransferRequest,
  searchBoard,
  setRequestSaved,
  submitQuote,
  takeFixedPriceRequest,
  updateTransferRequest,
} from "@/server/services/marketplace";
import { inHours, requestInput, verifiedTaxi } from "./helpers";

describe("Auftrag bearbeiten", () => {
  it("ändert offene eigene Aufträge, leert Felder und schreibt den Verlauf", async () => {
    const a = await verifiedTaxi();
    const input = requestInput();
    const req = await createTransferRequest(a.actor, input);
    await updateTransferRequest(a.actor, req.id, { ...input, passengers: 5, flightNumber: "", passengerName: "Familie Huber", clientReference: "NEU" }, 0);
    const row = await db.transferRequest.findUniqueOrThrow({ where: { id: req.id }, include: { passengersContact: true, events: true } });
    expect(row).toMatchObject({ passengers: 5, flightNumber: null, clientReference: "NEU", revision: 1, status: "OPEN" });
    expect(row.passengersContact.map((c) => c.name)).toEqual(["Familie Huber"]);
    const ev = row.events.find((e) => e.type === "request.updated")!;
    // Die interne Referenz steht nicht im Verlauf, den auch der Übernehmer sieht
    expect((ev.data as { changed: string[] }).changed.sort()).toEqual(["flightNumber", "passenger", "passengers"]);
  });

  it("nur der Auftraggeber, nur offen, nur mit aktuellem Stand und künftiger Abholung", async () => {
    const [a, b] = await Promise.all([verifiedTaxi(), verifiedTaxi()]);
    const input = requestInput({ priceMode: "FIXED" });
    const req = await createTransferRequest(a.actor, input);
    await expect(updateTransferRequest(b.actor, req.id, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(updateTransferRequest(a.actor, req.id, { ...input, pickupAt: inHours(-1).toISOString() })).rejects.toMatchObject({ code: "VALIDATION" });
    await updateTransferRequest(a.actor, req.id, { ...input, passengers: 4 }, 0);
    await expect(updateTransferRequest(a.actor, req.id, { ...input, passengers: 6 }, 0)).rejects.toMatchObject({ code: "CONFLICT" });
    await takeFixedPriceRequest(b.actor, req.id, { revision: 1 });
    await expect(updateTransferRequest(a.actor, req.id, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("niemand übernimmt zu einem Preis, den er nicht gesehen hat", async () => {
    const [a, b] = await Promise.all([verifiedTaxi(), verifiedTaxi()]);
    const input = requestInput({ priceMode: "FIXED", priceCents: 20000 });
    const req = await createTransferRequest(a.actor, input);
    await updateTransferRequest(a.actor, req.id, { ...input, priceCents: 10000 });
    await expect(takeFixedPriceRequest(b.actor, req.id, { revision: 0 })).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await takeFixedPriceRequest(b.actor, req.id, { revision: 1 })).agreedPriceCents).toBe(10000);
  });

  it("gleichzeitig ändern und übernehmen: die Buchung passt immer zum Auftrag", async () => {
    const [a, b] = await Promise.all([verifiedTaxi(), verifiedTaxi()]);
    const input = requestInput({ priceMode: "FIXED", priceCents: 20000 });
    const req = await createTransferRequest(a.actor, input);
    await Promise.allSettled([updateTransferRequest(a.actor, req.id, { ...input, priceCents: 10000 }), takeFixedPriceRequest(b.actor, req.id)]);
    const row = await db.transferRequest.findUniqueOrThrow({ where: { id: req.id }, include: { booking: true } });
    if (row.booking) expect(row.booking.agreedPriceCents).toBe(row.priceCents);
    else expect(row).toMatchObject({ status: "OPEN", priceCents: 10000 });
  });

  it("Angebote verfallen bei geänderter Leistung, nicht bei Adresse oder Hinweis", async () => {
    const [a, b] = await Promise.all([verifiedTaxi(), verifiedTaxi()]);
    const input = requestInput();
    const req = await createTransferRequest(a.actor, input);
    const q = await submitQuote(b.actor, req.id, { amountCents: 23000, vehicleCategory: "VAN" }, 0);
    const noSeconds = new Date(Math.floor(req.pickupAt.getTime() / 60_000) * 60_000).toISOString();
    expect(await updateTransferRequest(a.actor, req.id, { ...input, pickupAt: noSeconds })).toEqual({ changed: [], droppedQuotes: 0 });
    expect(await updateTransferRequest(a.actor, req.id, { ...input, pickupNotes: "Namensschild" })).toMatchObject({ droppedQuotes: 0 });
    expect(await updateTransferRequest(a.actor, req.id, { ...input, passengers: 7 })).toMatchObject({ droppedQuotes: 1 });
    await expect(acceptQuote(a.actor, q.id)).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(submitQuote(b.actor, req.id, { amountCents: 25000, vehicleCategory: "VAN" }, 0)).rejects.toMatchObject({ code: "CONFLICT" });
    await submitQuote(b.actor, req.id, { amountCents: 25000, vehicleCategory: "VAN" }, 2);
    // Der Auftraggeber sah noch 230 €
    await expect(acceptQuote(a.actor, q.id, 23000)).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await acceptQuote(a.actor, q.id, 25000)).agreedPriceCents).toBe(25000);
  });
});

describe("Merken und Sortieren", () => {
  it("merkt sichtbare Aufträge je Unternehmen", async () => {
    const [a, b, c] = await Promise.all([verifiedTaxi(), verifiedTaxi(), verifiedTaxi()]);
    const req = await createTransferRequest(a.actor, requestInput());
    await createTransferRequest(a.actor, requestInput());
    await setRequestSaved(b.actor, req.id, true);
    await setRequestSaved(b.actor, req.id, true);
    expect((await searchBoard(b.actor, { saved: "1" })).map((r) => r.id)).toEqual([req.id]);
    expect(await searchBoard(c.actor, { saved: "1" })).toEqual([]);
    expect((await getTransferRequest(b.actor, req.id)).saved).toBe(true);
    expect((await getTransferRequest(c.actor, req.id)).saved).toBe(false);
    await setRequestSaved(b.actor, req.id, false);
    expect(await searchBoard(b.actor, { saved: "1" })).toEqual([]);
    await expect(setRequestSaved(a.actor, req.id, true)).rejects.toMatchObject({ code: "NOT_FOUND" }); // eigener Auftrag
    const hidden = await createTransferRequest(a.actor, requestInput({ visibility: "INVITED", invitedOrgIds: [c.org.id] }));
    await expect(setRequestSaved(b.actor, hidden.id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("sortiert nach Preis, ohne Richtpreis zuletzt; unbekannte Werte schaden nicht", async () => {
    const [a, b] = await Promise.all([verifiedTaxi(), verifiedTaxi()]);
    for (const priceCents of [20000, undefined, 30000, 10000]) await createTransferRequest(a.actor, requestInput({ priceCents }));
    const prices = async (sort: string) => (await searchBoard(b.actor, { sort })).map((r) => r.priceCents);
    expect(await prices("price_desc")).toEqual([30000, 20000, 10000, null]);
    expect(await prices("price_asc")).toEqual([10000, 20000, 30000, null]);
    expect(await prices("unsinn")).toHaveLength(4);
  });
});
