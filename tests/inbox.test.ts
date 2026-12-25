import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDays, fromLocalInput, toLocalInput } from "@/lib/format";
import { makeT } from "@/lib/i18n";
import { dayPlan, layLanes } from "@/server/services/dispatch";
import { deleteOldNotifications, listNotifications, markNotificationsRead } from "@/server/services/inbox";
import { createTransferRequest, takeFixedPriceRequest } from "@/server/services/marketplace";
import { addJobAlert, listConversations, sendMessage } from "@/server/services/messages";
import { notifyNewRequest } from "@/server/notifications";
import { requestInput, verifiedAgency, verifiedTaxi } from "./helpers";

type A = Parameters<typeof listNotifications>[0];
const list = (actor: A, lang: "de" | "tr" = "de") => listNotifications(actor, makeT(lang), (d) => d.toISOString());

describe("Glocke", () => {
  it("Nachricht ist ungelesen, bis der Auftrag geöffnet wird; Dritte sehen nichts", async () => {
    const agency = await verifiedAgency("Reisebüro A");
    const taxi = await verifiedTaxi("Taxi B");
    const other = await verifiedTaxi("Taxi C");
    const req = await createTransferRequest(agency.actor, requestInput({ priceMode: "FIXED" }));
    await sendMessage(taxi.actor, req.id, { body: "Ist ein Kindersitz nötig?" });

    const bell = await list(agency.actor);
    expect([bell.unread, bell.unreadMessages]).toEqual([1, 1]);
    expect(bell.items[0].href).toBe(`/boerse/auftrag/${req.id}#nachrichten`);
    expect(bell.items[0].body).toContain("Taxi B");
    expect(JSON.stringify(bell)).not.toContain("Kindersitz");
    expect((await list(agency.actor, "tr")).items[0].title).not.toBe(bell.items[0].title);
    expect((await listConversations(agency.actor))[0].unread).toBe(true);
    expect((await list(other.actor)).items).toEqual([]);

    await markNotificationsRead(other.actor, req.id);
    expect((await list(agency.actor)).unread).toBe(1);
    await markNotificationsRead(agency.actor, req.id);
    expect((await list(agency.actor)).unread).toBe(0);
    expect((await listConversations(agency.actor))[0].unread).toBe(false);
  });

  it("neue Aufträge nur für gespeicherte Strecken; vergebene ohne Link; Altes wird gelöscht", async () => {
    const agency = await verifiedAgency();
    const plain = await verifiedTaxi("Taxi ohne Strecke");
    const saved = await verifiedTaxi("Taxi mit Strecke");
    const input = requestInput({ priceMode: "FIXED" });
    await addJobAlert(saved.actor, { from: input.pickupPlaceId });
    const req = await createTransferRequest(agency.actor, input);
    await db.notification.deleteMany();
    await notifyNewRequest(req.id);
    expect((await list(plain.actor)).items).toEqual([]);
    expect((await list(saved.actor)).items[0].href).toBe(`/boerse/auftrag/${req.id}`);
    await takeFixedPriceRequest(plain.actor, req.id);
    expect((await list(saved.actor)).items[0].href).toBeNull();

    await db.notification.updateMany({ data: { createdAt: new Date(Date.now() - 31 * 86_400_000) } });
    expect(await deleteOldNotifications()).toBeGreaterThan(0);
    expect(await db.notification.count()).toBe(0);
  });
});

describe("Tagesplan", () => {
  it("legt überlappende Fahrten nebeneinander", () => {
    const r = layLanes([{ from: 0, to: 60 }, { from: 30, to: 90 }, { from: 60, to: 120 }]);
    expect([r.lanes, r.placed.map((p) => p.lane)]).toEqual([2, [0, 1, 0]]);
  });

  it("zeigt nur eigene Fahrten des Tages in Wiener Zeit; ungültiges Datum zeigt heute", async () => {
    const agency = await verifiedAgency();
    const taxi = await verifiedTaxi("Taxi B");
    const other = await verifiedTaxi("Taxi C");
    const day = toLocalInput(addDays(new Date(), 3)).slice(0, 10);
    const req = await createTransferRequest(agency.actor, requestInput({ priceMode: "FIXED", pickupAt: fromLocalInput(`${day}T00:15`)!.toISOString() }));
    expect(req.pickupAt).toEqual(fromLocalInput(`${day}T00:15`));
    await takeFixedPriceRequest(taxi.actor, req.id);

    const plan = await dayPlan(taxi.actor, day);
    expect([plan.day, plan.rides, plan.fromHour, plan.columns[0].id]).toEqual([day, 1, 0, null]);
    expect(plan.week.find((d) => d.key === day)?.count).toBe(1);
    expect((await dayPlan(other.actor, day)).rides).toBe(0);
    for (const bad of ["2026-02-31", "quatsch", undefined]) expect((await dayPlan(taxi.actor, bad)).day).toBe(toLocalInput(new Date()).slice(0, 10));
  });
});
