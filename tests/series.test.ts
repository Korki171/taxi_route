import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { fromLocalInput, toLocalInput } from "@/lib/format";
import { icsEvent } from "@/lib/ics";
import { planConflicts } from "@/server/services/dispatch";
import { createTransferSeries, seriesOffsets } from "@/server/services/marketplace";
import { requestInput, verifiedAgency } from "./helpers";

const at = (v: string) => fromLocalInput(v)!;

describe("Serienfahrten", () => {
  it("überspringt bei Montag bis Freitag das Wochenende", () => {
    expect(seriesOffsets(at("2027-01-07T08:00"), "WEEKDAYS", 4)).toEqual([0, 1, 4, 5]); // Do, Fr, Mo, Di
    expect(seriesOffsets(at("2027-01-07T08:00"), "WEEKLY", 3)).toEqual([0, 7, 14]);
    expect(seriesOffsets(at("2027-01-07T08:00"), "ONCE", 5)).toEqual([0]);
  });

  it("legt je Termin einen Auftrag an, die Uhrzeit bleibt über die Zeitumstellung gleich", async () => {
    const a = await verifiedAgency();
    const all = await createTransferSeries(a.actor, requestInput({ pickupAt: at("2030-03-30T08:00").toISOString(), flightArrivalAt: at("2030-03-30T07:15").toISOString(), repeat: "DAILY", repeatCount: "3" }));
    expect(all.map((r) => toLocalInput(r.pickupAt))).toEqual(["2030-03-30T08:00", "2030-03-31T08:00", "2030-04-01T08:00"]);
    expect(toLocalInput(all[2].flightArrivalAt!)).toBe("2030-04-01T07:15");
    expect(await db.transferRequest.count({ where: { requesterOrgId: a.org.id } })).toBe(3);
    expect(await db.passengerContact.count({ where: { request: { requesterOrgId: a.org.id } } })).toBe(3);
  });

  it("lehnt zu lange Serien ab und legt dann nichts an", async () => {
    const a = await verifiedAgency();
    await expect(createTransferSeries(a.actor, requestInput({ repeat: "DAILY", repeatCount: "21" }))).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(createTransferSeries(a.actor, requestInput({ repeat: "DAILY" }))).rejects.toMatchObject({ code: "VALIDATION" });
    expect(await db.transferRequest.count({ where: { requesterOrgId: a.org.id } })).toBe(0);
  });
});

describe("Doppelbelegung", () => {
  const ride = (id: string, number: number, time: string, driverId: string | null, vehicleId: string | null = null, from = "innsbruck", to = "muc") =>
    ({ id, driverId, vehicleId, request: { number, pickupPlaceId: from, dropoffPlaceId: to, pickupAt: at(`2030-01-10T${time}`), estimatedMinutes: 120 } });

  it("meldet Fahrten, die sich mit Fahrer oder Fahrzeug nicht ausgehen", () => {
    const c = planConflicts([ride("a", 1, "08:00", "f1", "v1"), ride("b", 2, "09:00", "f1"), ride("c", 3, "09:00", "f2", "v1"), ride("d", 4, "09:00", null)]);
    expect([...c]).toEqual([["a", [2, 3]], ["b", [1]], ["c", [1]]]);
  });
  it("rechnet den Weg zur nächsten Abholung mit", () => {
    expect(planConflicts([ride("a", 1, "08:00", "f1"), ride("b", 2, "10:30", "f1")]).size).toBe(2); // müsste erst zurück nach Innsbruck
    expect(planConflicts([ride("a", 1, "08:00", "f1"), ride("b", 2, "10:00", "f1", null, "muc", "innsbruck")]).size).toBe(0);
  });
  it("meldet zwei Fahrten zur gleichen Zeit auch ohne bekannte Fahrzeit", () => {
    const x = ride("a", 1, "08:00", "f1", null, "muc", "muc");
    x.request.estimatedMinutes = 0;
    expect(planConflicts([x, { ...x, id: "b" }]).size).toBe(2);
  });
});

describe("Kalendereintrag", () => {
  const e = { uid: "1@t", start: new Date("2030-01-10T07:00:00Z"), minutes: 90, title: "Innsbruck → München (B-000001)", place: "Straße 1, Innsbruck", text: "Zeile 1\nZeile; 2", url: "https://example.com/x", cancelled: false };
  it("maskiert Sonderzeichen und hält die Zeilenlänge ein", () => {
    const ics = icsEvent({ ...e, text: `${e.text} ${"ä".repeat(100)}` });
    expect(ics).toContain("DTSTART:20300110T070000Z\r\nDTEND:20300110T083000Z");
    expect(ics).toContain("LOCATION:Straße 1\\, Innsbruck");
    expect(ics).toContain("DESCRIPTION:Zeile 1\\nZeile\\; 2");
    expect(Math.max(...ics.split("\r\n").map((l) => Buffer.byteLength(l)))).toBeLessThanOrEqual(75);
  });
});
