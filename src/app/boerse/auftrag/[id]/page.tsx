import { SubmitButton } from "@/components/SubmitButton";
import { Stops } from "@/components/Ticket";
import { ShareLink } from "@/components/ShareLink";
import { EscalateSelect } from "@/components/EscalateSelect";
import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import type { VehicleCategory } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { Load, ProviderPicker, Route, SaveButton, VehicleSelect } from "@/components/market";
import { Badge, Flash, StarMark, StarRow, Stars, type SP } from "@/components/ui";
import { fmtDateTime, fmtMinutes, fmtTime } from "@/lib/format";
import {
  BOOKING_STATUS_LABEL,
  INVITATION_STATUS_LABEL,
  TRIP_STAGE_LABEL,
  QUOTE_STATUS_LABEL,
  REQUEST_FIELD_LABEL,
  TRANSFER_STATUS_LABEL,
  RIDE_KIND_LABEL,
  VEHICLE_LABEL,
  priceStateLabel,
} from "@/lib/labels";
import { isCancelClosed, noShowAllowedFrom } from "@/lib/cancellation";
import { splitHandoff } from "@/lib/handoff";
import { formatCents } from "@/lib/money";
import { getPlace, placeName } from "@/lib/places";
import { roadRoute } from "@/lib/road-routes";
import { BoardMap } from "@/components/BoardMap";
import { actorCan } from "@/server/authz/context";
import { appUrl } from "@/server/email";
import { AppError } from "@/server/errors";
import { listVehicles } from "@/server/services/fleet";
import { escalateDueRequests } from "@/server/services/partners";
import { listThreads } from "@/server/services/messages";
import { listBookingDocuments } from "@/server/services/booking-extras";
import { listBookingRatings, ratingDeadline, ratingSummaries } from "@/server/services/ratings";
import { RATING_CATEGORIES, RATING_CATEGORY_LABEL } from "@/lib/rating-rules";
import { getTransferRequest, listProviderDirectory, MAX_INVITATIONS, referenceOf } from "@/server/services/marketplace";
import { markNotificationsRead } from "@/server/services/inbox";
import { EVENT_LABEL } from "@/server/services/transfer-events";
import { requireOrgActor } from "@/server/web";
import { getI18n } from "@/server/i18n";
import {
  acceptQuoteAction,
  advanceAudienceAction,
  setEscalationAction,
  bookingTransitionAction,
  cancelTransferRequestAction,
  declineInvitationAction,
  inviteProvidersAction,
  rateBookingAction,
  replyRatingAction,
  reportRatingAction,
  openToMarketAction,
  rejectQuoteAction,
  submitQuoteAction,
  takeFixedPriceAction,
  sendMessageAction,
  takeOwnRequestAction,
  uploadBookingDocumentAction,
  withdrawQuoteAction,
} from "../../../actions";

const STAGES = ["Anfrage", "Angebote", "Bestätigt", "Unterwegs", "Durchgeführt"];

function stageIndex(status: string, hasQuotes: boolean) {
  switch (status) {
    case "OPEN": return hasQuotes ? 1 : 0;
    case "ASSIGNED": return 2;
    case "IN_PROGRESS": return 3;
    case "COMPLETED": return 4;
    default: return -1;
  }
}

export default async function RequestDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { t, f, locale } = await getI18n();
  const { id } = await params;
  const sp = await searchParams;
  const actor = await requireOrgActor();
  await escalateDueRequests().catch(() => 0);
  const data = await getTransferRequest(actor, id).catch((e) => {
    if (e instanceof AppError && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  await markNotificationsRead(actor, id).catch(() => 0);
  const { role, request: r, contacts, quotes, events, invitations } = data;
  const myInvitation = role === "market" ? invitations[0] : undefined;
  const canInvite = role === "requester" && r.status === "OPEN" && actorCan(actor, "transfers.request") && invitations.length < MAX_INVITATIONS;
  const invitedIds = new Set(invitations.map((i) => i.providerOrgId));
  const moreProviders = canInvite ? (await listProviderDirectory(actor)).filter((p) => !invitedIds.has(p.id)) : [];
  const booking = r.booking;
  const myQuote = role === "market" ? quotes[0] : undefined;
  const openQuotes = quotes.filter((q) => q.status === "SUBMITTED");
  const vehicles = role === "market" && actorCan(actor, "fleet.manage") ? (await listVehicles(actor)).filter((v) => v.active) : [];
  const tripLine = t("{route}, Abholung {pickup}.", { route: `${t(placeName(r.pickupPlaceId))} → ${t(placeName(r.dropoffPlaceId))}`, pickup: f.dateTime(r.pickupAt) });
  const stage = stageIndex(r.status, role === "requester" ? openQuotes.length > 0 : !!myQuote);
  const orgName = (orgId: string | null) =>
    orgId === actor.org.id ? t("Ihr Unternehmen")
      : orgId === r.requesterOrg.id ? r.requesterOrg.name
      : orgId && orgId === booking?.providerOrgId ? booking.providerOrg.name
      : quotes.find((q) => q.providerOrgId === orgId)?.providerOrg.name
        ?? invitations.find((i) => i.providerOrgId === orgId)?.providerOrg.name ?? t("Anbieter");
  const chat = await listThreads(actor, id).catch(() => null);
  // Storno und No-Show (src/lib/cancellation.ts): nur dokumentiert, die Folgen regeln die Unternehmen selbst
  const now = new Date();
  const noShowOpen = !!booking && booking.status === "IN_PROGRESS" && booking.tripStage === "AT_PICKUP" && now >= noShowAllowedFrom(r.pickupAt, r.flightNumber) && actorCan(actor, "jobs.accept");
  const cancelClosed = !!booking && isCancelClosed(booking.status);
  const canStatement = cancelClosed && (actorCan(actor, "bookings.manage") || actorCan(actor, "jobs.accept"))
    && !events.some((e) => e.type === "booking.statement" && e.actorOrgId === actor.org.id);
  const bookingDocs = booking && booking.status !== "CANCELLED" ? await listBookingDocuments(actor, booking.id) : [];
  const canDocs = !!booking && booking.status !== "CANCELLED" && (actorCan(actor, "bookings.manage") || actorCan(actor, "jobs.accept"));
  // Bewertungen: Schnitt je Firma und die Bewertungen zu dieser Buchung
  const stars = await ratingSummaries([r.requesterOrg.id, ...(booking ? [booking.providerOrgId] : []), ...quotes.map((q) => q.providerOrgId)]);
  const rateable = !!booking && booking.status === "COMPLETED" && booking.providerOrgId !== booking.requesterOrgId;
  const rateDeadline = booking ? ratingDeadline(booking) : null;
  const ratings = rateable ? await listBookingRatings(actor, booking.id) : [];
  const myRating = ratings.find((x) => x.fromOrgId === actor.org.id);
  // Die Bewertung der anderen Seite kommt erst, wenn sie sichtbar ist
  const theirRating = ratings.find((x) => x.toOrgId === actor.org.id);
  const canManageBooking = actorCan(actor, "bookings.manage") || actorCan(actor, "jobs.accept");
  const canRate = rateable && !myRating && canManageBooking && !!rateDeadline && now <= rateDeadline;
  const myRateRole = role === "requester" ? "requester" : "provider";
  const theirRateRole = myRateRole === "requester" ? "provider" : "requester";
  const avgText = (n: number) => n.toFixed(1).replace(".", locale === "en" ? "." : ",");
  const otherName = booking ? (role === "requester" ? booking.providerOrg.name : r.requesterOrg.name) : "";
  // Live-Status-Link für Auftraggeber und Fahrgast (ohne Login), solange die Buchung aktiv ist
  const trackUrl = booking && (booking.status === "CONFIRMED" || booking.status === "IN_PROGRESS") ? appUrl(`/t/${booking.trackToken}`) : null;
  const scope = booking?.scope as { vehicleCategory?: VehicleCategory | null } | undefined;
  const share = r.handoffSharePercent;
  const giver = role === "requester" ? t("Ihr Unternehmen") : r.requesterOrg.name;
  const listedSplit = share > 0 && r.priceCents ? splitHandoff(r.priceCents, share) : null;

  const ends = [r.pickupPlaceId, r.dropoffPlaceId].flatMap((p) => getPlace(p) ?? []).map((p) => ({ id: p.id, name: t(p.name), lat: p.lat, lng: p.lng, jobs: [] }));

  return (
    <AppShell actor={actor}>
      <p className="back">
        <Link href={role === "market" ? "/boerse" : role === "requester" ? "/boerse?view=meine" : "/boerse?view=uebernommen"}>{t("← Zur Börse")}</Link>
      </p>
      <header className={`ride-head k-${r.kind}`}>
        <div>
          <p className="ride-kind">{t(RIDE_KIND_LABEL[r.kind])} · {referenceOf(r.number)}</p>
          <h1><Stops from={r.pickupPlaceId} to={r.dropoffPlaceId} /></h1>
        </div>
        <p className="ride-when">
          <span>{f.day(r.pickupAt)}</span>
          <strong>{f.time(r.pickupAt)}</strong>
          <span>{r.pickupWindowMinutes ? `± ${r.pickupWindowMinutes} min · ` : ""}{t("Fahrzeit ca. {n}", { n: f.minutes(r.estimatedMinutes) })}</span>
        </p>
        <div className="inline">
          {r.visibility === "INVITED" && <span className="badge neutral">{t("Gezielte Anfrage")}</span>}
          {role === "requester" && r.status === "OPEN" && openQuotes.length > 0 ? <Badge status="QUOTED">{t("Angebote erhalten")}</Badge> : <Badge status={r.status}>{t(TRANSFER_STATUS_LABEL[r.status])}</Badge>}
          {role === "market" && actorCan(actor, "jobs.accept") && <SaveButton requestId={r.id} saved={data.saved} />}
          {role === "requester" && r.status === "OPEN" && actorCan(actor, "transfers.request") && <Link href={`/boerse/auftrag/${r.id}/bearbeiten`} className="btn secondary">{t("Bearbeiten")}</Link>}
          {role === "requester" && actorCan(actor, "transfers.request") && (
            <>
              <Link href={`/boerse/neu?vorlage=${r.id}`}>{t("Noch einmal einstellen")}</Link>
              <Link href={`/boerse/neu?vorlage=${r.id}&rueck=1`}>{t("Rückfahrt einstellen")}</Link>
            </>
          )}
        </div>
        <BoardMap points={ends} rides={[{ id: r.id, path: roadRoute(r.pickupPlaceId, r.dropoffPlaceId) }]} label={t("Karte der Strecke")} />
      </header>
      <Flash searchParams={sp} />

      {myInvitation?.status === "PENDING" && r.status === "OPEN" && (
        <section className="card">
          <h2>{t("Direktanfrage von {org}", { org: r.requesterOrg.name })}</h2>
          <p className="muted">{t("{org} bittet Ihr Unternehmen gezielt um ein Angebot. Geben Sie unten ein Angebot ab oder lehnen Sie ab, damit der Auftraggeber rechtzeitig weitersuchen kann.", { org: r.requesterOrg.name })}</p>
          <form action={declineInvitationAction} className="inline decline">
            <input type="hidden" name="requestId" value={r.id} />
            <input name="note" maxLength={300} placeholder={t("Grund, optional (z. B. kein Fahrzeug frei)")} aria-label={t("Grund der Ablehnung")} />
            <SubmitButton className="secondary">{t("Anfrage ablehnen")}</SubmitButton>
          </form>
        </section>
      )}

      {stage >= 0 ? (
        <div className={`state-strip k-${r.kind}`} aria-label={t("Fortschritt")}>
          {STAGES.map((s, i) => (
            <span key={s} className={i === stage ? "on" : i < stage ? "done" : undefined} aria-current={i === stage ? "step" : undefined}>{t(s)}</span>
          ))}
        </div>
      ) : (
        <p className="flash error">{t("Dieser Auftrag ist {status}.", { status: t(TRANSFER_STATUS_LABEL[r.status]).toLowerCase() })}</p>
      )}

      <div className="detail-cols">
        <div className="detail-col">
        <section className="card">
          <h2>{t("Leistung")}</h2>
          <dl className="kv">
            <dt>{t("Art der Fahrt")}</dt><dd>{t(RIDE_KIND_LABEL[r.kind])}</dd>
            <dt>{t("Fahrgäste")}</dt><dd><Load passengers={r.passengers} luggage={r.luggage} ski={r.skiEquipment} /></dd>
            <dt>{t("Fahrzeug")}</dt><dd>{r.vehicleCategory ? t(VEHICLE_LABEL[r.vehicleCategory]) : t("beliebig, passend zur Gruppe")}</dd>
            {r.childSeats > 0 && <><dt>{t("Kindersitze")}</dt><dd>{r.childSeats}</dd></>}
            {r.specialLuggage && <><dt>{t("Sondergepäck")}</dt><dd>{r.specialLuggage}</dd></>}
            {r.requirements && <><dt>{t("Anforderungen")}</dt><dd>{r.requirements}</dd></>}
            {r.flightNumber && <><dt>{t("Flug")}</dt><dd>{r.flightNumber}{r.flightArrivalAt ? `, Landung ${f.time(r.flightArrivalAt)}` : ""}</dd></>}
            {r.bookingTerms && <><dt>{t("Bedingungen")}</dt><dd>{r.bookingTerms}</dd></>}
            <dt>{t("Storno")}</dt><dd>{r.cancellationTerms || t("Keine Stornobedingungen vereinbart")}</dd>
          </dl>
        </section>

        {role !== "market" && (
          <section className="card">
            <h2>{t("Abholung und Fahrgast")}</h2>
            <dl className="kv">
              <dt>{t("Abholadresse")}</dt><dd>{r.pickupAddress ?? t(placeName(r.pickupPlaceId))}</dd>
              <dt>{t("Zieladresse")}</dt><dd>{r.dropoffAddress ?? t(placeName(r.dropoffPlaceId))}</dd>
              {r.pickupNotes && <><dt>{t("Hinweise")}</dt><dd>{r.pickupNotes}</dd></>}
              {contacts.map((c) => <Fragment key={c.id}><dt>{t("Fahrgast")}</dt><dd>{c.name}{c.phone ? `, ${c.phone}` : ""}</dd></Fragment>)}
            </dl>
          </section>
        )}
        </div>
        <div className="detail-col detail-aside">
      {role === "market" && r.status === "OPEN" && (
        <section className="card act-card" id="aktion">
          {r.priceMode === "FIXED" && (
            <>
              <h2>{t("Zum Festpreis übernehmen")}</h2>
              <p className="muted">{t("Mit der Übernahme ist der Auftrag verbindlich vergeben. Wer zuerst bestätigt, erhält ihn, eine doppelte Vergabe ist ausgeschlossen.")}</p>
              {listedSplit && <p className="price-note price-share">{t("{org} behält {p} % ({share}). Sie fahren für {amount}.", { org: r.requesterOrg.name, p: share, share: f.money(listedSplit.shareCents), amount: f.money(listedSplit.providerCents) })}</p>}
              <p className="price-note">{r.cancellationTerms
                ? t("Mit der Übernahme gelten die Stornobedingungen von {org}: {terms}", { org: r.requesterOrg.name, terms: r.cancellationTerms })
                : t("Mit der Übernahme gilt: Es sind keine Stornobedingungen vereinbart.")}</p>
              <form action={takeFixedPriceAction} className="inline">
                <input type="hidden" name="requestId" value={r.id} />
                <input type="hidden" name="revision" value={r.revision} />
                {vehicles.length > 0 && (
                  <select name="vehicleId" defaultValue="" aria-label={t("Fahrzeug")}>
                    <option value="">{t("Fahrzeug später zuweisen")}</option>
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.label} · {t(VEHICLE_LABEL[v.category])} · {t("{n} Plätze", { n: v.seats })}</option>)}
                  </select>
                )}
                <SubmitButton className="accent" confirm={{ title: t("Fahrt für {price} verbindlich übernehmen?", { price: f.money(r.priceCents) }), text: `${tripLine} ${r.cancellationTerms ? t("Stornobedingungen: {terms}", { terms: r.cancellationTerms }) : t("Es sind keine Stornobedingungen vereinbart.")}`, yes: t("Verbindlich übernehmen"), no: t("Abbrechen") }}>{t("Für {price} verbindlich übernehmen", { price: f.money(r.priceCents) })}</SubmitButton>
              </form>
            </>
          )}
          {r.priceMode === "NEGOTIABLE" && actorCan(actor, "quotes.submit") && (
            <>
              <h2>{myQuote?.status === "SUBMITTED" ? t("Ihr Angebot ändern") : t("Angebot abgeben")}</h2>
              {myQuote && <p><Badge status={myQuote.status}>{t(QUOTE_STATUS_LABEL[myQuote.status])}</Badge> {f.money(myQuote.amountCents)} · {t(VEHICLE_LABEL[myQuote.vehicleCategory])}{share > 0 ? ` · ${t("Sie erhalten {amount}", { amount: f.money(splitHandoff(myQuote.amountCents, share).providerCents) })}` : ""}</p>}
              {share > 0 && <p className="price-note price-share">{t("Ihr Preis ist der Fahrpreis. Davon behält {org} {p} % als Abgabe-Anteil.", { org: r.requesterOrg.name, p: share })}</p>}
              <p className="price-note">{r.cancellationTerms
                ? t("Wird Ihr Angebot angenommen, gelten die Stornobedingungen von {org}: {terms}", { org: r.requesterOrg.name, terms: r.cancellationTerms })
                : t("Wird Ihr Angebot angenommen, gilt: Es sind keine Stornobedingungen vereinbart.")}</p>
              {(!myQuote || myQuote.status === "SUBMITTED" || myQuote.status === "WITHDRAWN") && (
                <form action={submitQuoteAction} className="stack">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="revision" value={r.revision} />
                  <div className="fields">
                    <label>{t("Ihr Preis in €")}<input name="amount" inputMode="decimal" required defaultValue={myQuote ? (myQuote.amountCents / 100).toFixed(2).replace(".", ",") : ""} /></label>
                    <label>{t("Fahrzeug")}<VehicleSelect name="vehicleCategory" required defaultValue={myQuote?.vehicleCategory ?? r.vehicleCategory ?? undefined} /></label>
                    <label>{t("Gültig bis")}<input type="datetime-local" name="validUntil" /></label>
                  </div>
                  <label>{t("Nachricht an den Auftraggeber")}<textarea name="message" rows={2} maxLength={500} defaultValue={myQuote?.message ?? ""} /></label>
                  <div className="inline">
                    <SubmitButton className="accent">{myQuote?.status === "SUBMITTED" ? t("Angebot aktualisieren") : t("Angebot abgeben")}</SubmitButton>
                  </div>
                </form>
              )}
              {myQuote?.status === "SUBMITTED" && (
                <form action={withdrawQuoteAction} className="gap-top">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="quoteId" value={myQuote.id} />
                  <SubmitButton className="link">{t("Angebot zurückziehen")}</SubmitButton>
                </form>
              )}
              <p className="price-note">{t("Ein Angebot ist erst verbindlich, wenn der Auftraggeber es annimmt.")}</p>
            </>
          )}
        </section>
      )}
        <section className="card price-card">
          <h2>{t("Preis")}</h2>
          {booking ? (
            <>
              <p className="price-big">{f.money(booking.agreedPriceCents)}</p>
              <p className="price-note">{t("Bestätigter Preis, verbindlich vereinbart am {date}", { date: f.dateTime(booking.acceptedAt) })}</p>
              {booking.handoffShareCents > 0 && (
                <dl className="kv handoff-split">
                  <dt>{t("Abgabe-Anteil ({p} %)", { p: booking.handoffSharePercent })}</dt><dd>{f.money(booking.handoffShareCents)} {t("für {org}", { org: giver })}</dd>
                  <dt>{t("Ausführendes Unternehmen")}</dt><dd className="price-fixed">{f.money(booking.agreedPriceCents - booking.handoffShareCents)}</dd>
                </dl>
              )}
            </>
          ) : (
            <>
              <p className="price-big">
                {r.priceCents ? f.money(r.priceCents) : t("offen")}
              </p>
              <p className="price-note">{t(priceStateLabel(r.priceMode))}{r.quoteDeadline ? ` · ${t("Angebote bis")} ${f.dateTime(r.quoteDeadline)}` : ""}</p>
              {share > 0 && (
                <dl className="kv handoff-split">
                  <dt>{t("Abgabe-Anteil")}</dt><dd>{t("{p} % für {org}", { p: share, org: giver })}{listedSplit ? `, ${f.money(listedSplit.shareCents)}` : ""}</dd>
                  <dt>{t("Für den Übernehmer")}</dt><dd className="price-fixed">{listedSplit ? f.money(listedSplit.providerCents) : t("Preis minus {p} %", { p: share })}</dd>
                </dl>
              )}
            </>
          )}
          {(share > 0 || (booking?.handoffShareCents ?? 0) > 0) && <p className="price-note">{t("Den Anteil rechnen die Unternehmen direkt miteinander ab. Transferborsa erhält davon nichts.")}</p>}
          <p className="price-note">{t("Keine Zahlungsabwicklung über die Plattform.")}</p>
        </section>

        <section className="card">
          <h2>{t("Auftraggeber")}</h2>
          <dl className="kv">
            <dt>{t("Unternehmen")}</dt><dd>{r.requesterOrg.name}, {r.requesterOrg.city} <Badge status="VERIFIED">{t(r.requesterOrg.type === "TRANSPORT_COMPANY" ? "Konzession geprüft" : "geprüft")}</Badge> <Stars rating={stars.get(r.requesterOrg.id)} /></dd>
            {r.requesterOrg.email && <><dt>{t("E-Mail")}</dt><dd>{r.requesterOrg.email}</dd></>}
            {r.requesterOrg.phone && <><dt>{t("Telefon")}</dt><dd>{r.requesterOrg.phone}</dd></>}
            {role === "requester" && r.orderLink && <><dt>{t("Bestellt über")}</dt><dd>{r.orderLink.label}</dd></>}
            {r.clientReference && <><dt>{t("Ihre Referenz")}</dt><dd>{r.clientReference}</dd></>}
          </dl>
          {role === "market" && <p className="price-note">{t("Adressen, Abholhinweise und Fahrgastdaten werden erst nach der verbindlichen Vergabe sichtbar.")}</p>}
        </section>

        </div>
      </div>

      {role === "requester" && r.priceMode === "NEGOTIABLE" && (
        <section className="card">
          <h2>{t("Angebote vergleichen")}</h2>
          {quotes.length === 0 ? <p className="empty">{t("Noch keine Angebote eingegangen.")}</p> : (
            <div className="table-wrap">
              <table className="responsive">
                <thead><tr><th>{t("Anbieter")}</th><th>{t("Fahrzeug")}</th><th>{t("Nachricht")}</th><th className="num">{t("Preis")}</th><th>{t("Status")}</th><th></th></tr></thead>
                <tbody>
                  {quotes.map((q, i) => (
                    <tr key={q.id} className={i === 0 && q.status === "SUBMITTED" ? "match" : undefined}>
                      <td>{q.providerOrg.name}<span className="price-note">{q.providerOrg.city}{q.providerOrg.transportProfile?.fleetSize ? ` · ${t("{n} Fahrzeuge", { n: q.providerOrg.transportProfile.fleetSize })}` : ""}</span><Badge status="VERIFIED">{t("Konzession geprüft")}</Badge> <Stars rating={stars.get(q.providerOrgId)} /></td>
                      <td data-label={t("Fahrzeug")}>{t(VEHICLE_LABEL[q.vehicleCategory])}</td>
                      <td data-label={t("Nachricht")}>{q.message ?? <span className="muted">–</span>}{q.validUntil && <span className="price-note">gültig bis {f.dateTime(q.validUntil)}</span>}</td>
                      <td className="num price-fixed">{f.money(q.amountCents)}{share > 0 && <span className="price-note price-share">{t("Ihr Anteil {amount}", { amount: f.money(splitHandoff(q.amountCents, share).shareCents) })}</span>}{r.priceCents ? <span className="price-note">{t("Richtpreis")} {f.money(r.priceCents)}</span> : null}</td>
                      <td><Badge status={q.status}>{t(QUOTE_STATUS_LABEL[q.status])}</Badge></td>
                      <td>
                        {r.status === "OPEN" && q.status === "SUBMITTED" && actorCan(actor, "bookings.manage") && (
                          <div className="inline">
                            <form action={acceptQuoteAction}>
                              <input type="hidden" name="requestId" value={r.id} />
                              <input type="hidden" name="quoteId" value={q.id} />
                              <input type="hidden" name="amountCents" value={q.amountCents} />
                              <SubmitButton confirm={{ title: t("Angebot von {org} für {price} annehmen?", { org: q.providerOrg.name, price: f.money(q.amountCents) }), text: `${tripLine} ${t("Die Buchung ist dann verbindlich, alle anderen Angebote werden abgelehnt.")}`, yes: t("Verbindlich annehmen"), no: t("Abbrechen") }}>{t("Annehmen")}</SubmitButton>
                            </form>
                            <form action={rejectQuoteAction}>
                              <input type="hidden" name="requestId" value={r.id} />
                              <input type="hidden" name="quoteId" value={q.id} />
                              <SubmitButton className="link">{t("Ablehnen")}</SubmitButton>
                            </form>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {r.status === "OPEN" && <p className="price-note">{t("Mit der Annahme wird die Buchung verbindlich, alle anderen Angebote werden automatisch abgelehnt.")}</p>}
        </section>
      )}

      {role === "requester" && (invitations.length > 0 || r.status === "OPEN") && (
        <section className="card">
          <div className="head-row">
            <h2>{t("Angefragte Unternehmen")}</h2>
            <span className="muted">{t(r.visibility === "INVITED" ? "Nur diese Unternehmen sehen den Auftrag." : "Der Auftrag steht zusätzlich in der ganzen Börse.")}</span>
          </div>
          {invitations.length === 0 ? <p className="empty">{t("Noch keine Unternehmen gezielt angefragt.")}</p> : (
            <table className="responsive">
              <tbody>
                {invitations.map((i) => (
                  <tr key={i.id}>
                    <td>{i.providerOrg.name}<span className="price-note">{i.providerOrg.city}</span></td>
                    <td data-label={t("Angefragt")}>{f.dateTime(i.createdAt)}</td>
                    <td>
                      <Badge status={i.status}>{t(INVITATION_STATUS_LABEL[i.status])}</Badge>
                      {i.declineNote && <span className="price-note">„{i.declineNote}“</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {r.visibility === "INVITED" && r.status === "OPEN" && (
            <form action={openToMarketAction} className="gap-top">
              <input type="hidden" name="requestId" value={r.id} />
              <SubmitButton className="secondary">{t("Für die ganze Börse freigeben")}</SubmitButton>
            </form>
          )}
          {canInvite && moreProviders.length > 0 && (
            <details className="more-actions gap-top">
              <summary>{t("Weitere Unternehmen anfragen")}</summary>
              <form action={inviteProvidersAction} className="stack gap-top">
                <input type="hidden" name="requestId" value={r.id} />
                <ProviderPicker providers={moreProviders} />
                <div><SubmitButton>{t("Ausgewählte anfragen")}</SubmitButton></div>
              </form>
            </details>
          )}
        </section>
      )}

      {booking && (
        <section className="card">
          <div className="head-row">
            <h2>{t("Buchung {ref}", { ref: `B-${String(r.number).padStart(6, "0")}` })}</h2>
            <Badge status={booking.status}>{t(BOOKING_STATUS_LABEL[booking.status])}</Badge>
          </div>
          <dl className="kv">
            <dt>{t("Ausführend")}</dt><dd>{booking.providerOrg.name}, {booking.providerOrg.city} <Badge status="VERIFIED">{t("Konzession geprüft")}</Badge> <Stars rating={stars.get(booking.providerOrgId)} /></dd>
            {role === "requester" && booking.providerOrg.phone && <><dt>{t("Telefon")}</dt><dd>{booking.providerOrg.phone}</dd></>}
            {role === "requester" && booking.providerOrg.email && <><dt>{t("E-Mail")}</dt><dd>{booking.providerOrg.email}</dd></>}
            <dt>{t("Bestätigter Preis")}</dt><dd className="price-fixed">{f.money(booking.agreedPriceCents)}</dd>
            {booking.handoffShareCents > 0 && (
              <>
                <dt>{t("Abgabe-Anteil ({p} %)", { p: booking.handoffSharePercent })}</dt><dd>{f.money(booking.handoffShareCents)} {t("für {org}", { org: giver })}</dd>
                <dt>{t("Ausführendes Unternehmen")}</dt><dd>{f.money(booking.agreedPriceCents - booking.handoffShareCents)}</dd>
              </>
            )}
            <dt>{t("Fahrzeug")}</dt><dd>{booking.vehicle ? `${booking.vehicle.label} (${t(VEHICLE_LABEL[booking.vehicle.category])})` : scope?.vehicleCategory ? t(VEHICLE_LABEL[scope.vehicleCategory]) : t("wird vom Unternehmen zugewiesen")}</dd>
            {role === "provider" && (
              <><dt>{t("Fahrer")}</dt><dd>{booking.driver?.name ?? <span className="muted">{t("noch nicht zugewiesen")}</span>}{actorCan(actor, "fleet.manage") && (booking.status === "CONFIRMED" || booking.status === "IN_PROGRESS") && <> · <Link href="/flotte/live#disposition">{t("Disposition")}</Link></>}</dd></>
            )}
            {booking.tripStage && <><dt>{t("Fortschritt")}</dt><dd>{t(TRIP_STAGE_LABEL[booking.tripStage])}</dd></>}
            <dt>{t("Storno")}</dt><dd>{booking.cancellationTerms || t("Keine Stornobedingungen vereinbart")}</dd>
            <dt>{t("Vereinbart")}</dt><dd>{f.dateTime(booking.acceptedAt)}{" "}{booking.quoteId ? t("durch Annahme eines Angebots") : t("durch Übernahme zum Festpreis")}</dd>
            {booking.completedAt && <><dt>{t("Abgeschlossen")}</dt><dd>{f.dateTime(booking.completedAt)}{booking.completionNote ? `, ${booking.completionNote}` : ""}</dd></>}
          </dl>
          <p className="price-note">{t("Der Leistungsumfang ist zum Zeitpunkt der Vereinbarung festgehalten und ändert sich nicht mehr.")}</p>
          <div className="actions-row gap-top">
            <a href={`/api/bookings/${booking.id}/confirmation`} className="btn secondary" target="_blank" rel="noopener">{t("Auftragsbestätigung (PDF)")}</a>
            {booking.status === "CONFIRMED" && <a href={`/api/bookings/${booking.id}/kalender`} className="btn secondary">{t("In den Kalender")}</a>}
            {cancelClosed && <a href={`/api/bookings/${booking.id}/storno-beleg`} className="btn secondary" target="_blank" rel="noopener">{t("Storno-Beleg (PDF)")}</a>}
            {trackUrl && (
              <>
                <a href={trackUrl} className="btn secondary" target="_blank" rel="noopener">{t("Live-Status")}</a>
                <a href={`https://wa.me/?text=${encodeURIComponent(t("Ihre Fahrt {route} live verfolgen: {url}", { route: `${t(placeName(r.pickupPlaceId))} → ${t(placeName(r.dropoffPlaceId))}`, url: trackUrl }))}`} className="btn secondary" target="_blank" rel="noopener">{t("Link per WhatsApp senden")}</a>
              </>
            )}
            {role === "provider" && booking.status === "CONFIRMED" && (
              <form action={bookingTransitionAction}>
                <input type="hidden" name="requestId" value={r.id} />
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="to" value="start" />
                <SubmitButton>{t("Fahrt beginnen")}</SubmitButton>
              </form>
            )}
            {role === "provider" && noShowOpen && (
              <form action={bookingTransitionAction}>
                <input type="hidden" name="requestId" value={r.id} />
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="to" value="no_show" />
                <SubmitButton className="danger" confirm={{ title: t("Fahrgast als nicht erschienen melden?"), text: t("Die Fahrt wird damit beendet. Das lässt sich nicht zurücknehmen."), yes: t("Nicht erschienen melden"), no: t("Abbrechen") }}>{t("Fahrgast nicht erschienen")}</SubmitButton>
              </form>
            )}
            {role === "provider" && (booking.status === "CONFIRMED" || booking.status === "IN_PROGRESS") && (
              <form action={bookingTransitionAction} className="inline">
                <input type="hidden" name="requestId" value={r.id} />
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="to" value="complete" />
                <input name="note" placeholder={t("Notiz, optional")} aria-label={t("Notiz")} />
                <SubmitButton className="secondary">{t("Als durchgeführt melden")}</SubmitButton>
              </form>
            )}
          </div>
          {canStatement && (
            <form action={bookingTransitionAction} className="stack gap-top">
              <input type="hidden" name="requestId" value={r.id} />
              <input type="hidden" name="bookingId" value={booking.id} />
              <input type="hidden" name="to" value="statement" />
              <label>{t("Stellungnahme")} <small>{t("einmal je Unternehmen")}</small>
                <textarea name="note" rows={2} maxLength={1000} required />
                <span className="price-note">{t("Steht im Verlauf und auf dem Storno-Beleg. Den Status ändert sie nicht, klären müssen Sie das direkt miteinander.")}</span>
              </label>
              <div><SubmitButton className="secondary">{t("Stellungnahme abgeben")}</SubmitButton></div>
            </form>
          )}
          {booking.status !== "CANCELLED" && booking.status !== "DISPUTED" && booking.status !== "NO_SHOW" && (
            <details className="more-actions gap-top">
              <summary>{t("Stornieren oder Problem melden")}</summary>
              <div className="stack gap-top">
                {role === "provider" && booking.status === "CONFIRMED" && r.pickupAt > new Date() && (
                  <form action={bookingTransitionAction} className="inline">
                    <input type="hidden" name="requestId" value={r.id} />
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <input type="hidden" name="to" value="return" />
                    <input name="note" required placeholder={t("Grund der Rückgabe")} aria-label={t("Grund der Rückgabe")} />
                    <SubmitButton className="danger" confirm={{ title: t("Auftrag zurückgeben?"), text: `${tripLine} ${t("Der Auftrag wird wieder frei, der Auftraggeber wird informiert.")}`, yes: t("Auftrag zurückgeben"), no: t("Abbrechen") }}>{t("Auftrag zurückgeben")}</SubmitButton>
                  </form>
                )}
                {booking.status === "CONFIRMED" && (
                  <p className="flush">
                    {booking.cancellationTerms
                      ? t("Vereinbarte Stornobedingungen: {terms}", { terms: booking.cancellationTerms })
                      : t("Für diese Buchung sind keine Stornobedingungen vereinbart.")}
                  </p>
                )}
                {booking.status === "CONFIRMED" && (role === "requester" || r.pickupAt <= new Date()) && (
                  <form action={bookingTransitionAction} className="inline">
                    <input type="hidden" name="requestId" value={r.id} />
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <input type="hidden" name="to" value="cancel" />
                    <input name="note" required placeholder={t("Grund der Stornierung")} aria-label={t("Grund der Stornierung")} />
                    <SubmitButton className="danger" confirm={{ title: t("Buchung stornieren?"), text: `${tripLine} ${booking.cancellationTerms ? t("Stornobedingungen: {terms}", { terms: booking.cancellationTerms }) : t("Es sind keine Stornobedingungen vereinbart.")} ${t("Das lässt sich nicht zurücknehmen.")}`, yes: t("Buchung stornieren"), no: t("Abbrechen") }}>{t("Buchung stornieren")}</SubmitButton>
                  </form>
                )}
                <form action={bookingTransitionAction} className="inline">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <input type="hidden" name="to" value="dispute" />
                  <input name="note" required placeholder={t("Was ist passiert?")} aria-label={t("Problembeschreibung")} />
                  <SubmitButton className="danger">{t("Problem melden")}</SubmitButton>
                </form>
              </div>
            </details>
          )}
        </section>
      )}

      {rateable && (canRate || myRating || theirRating) && (
        <section className="card stack" id="bewertung">
          <h2>{t("Bewertung")}</h2>
          {canRate && (
            <form action={rateBookingAction} className="stack">
              <input type="hidden" name="requestId" value={r.id} />
              <input type="hidden" name="bookingId" value={booking.id} />
              <p className="flush">{t("Wie war die Zusammenarbeit mit {org}?", { org: otherName })}</p>
              {RATING_CATEGORIES[myRateRole].map((k) => (
                <fieldset className="star-pick" key={k}>
                  <legend>{t(RATING_CATEGORY_LABEL[k])}</legend>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n}><input type="radio" name={k} value={n} required defaultChecked={n === 5} /> <StarRow n={n} /><span className="sr-only">{t("{n} von 5", { n })}</span></label>
                  ))}
                </fieldset>
              ))}
              <label>{t("Kommentar, optional")}<textarea name="comment" rows={2} maxLength={300} placeholder={t("z. B. pünktlich, sauberes Fahrzeug, schnell bezahlt")} /></label>
              {rateDeadline && <p className="price-note">{t("Bewerten können Sie bis {date}. Sichtbar wird Ihre Bewertung, sobald {org} ebenfalls bewertet hat.", { date: f.date(rateDeadline), org: otherName })}</p>}
              <div><SubmitButton>{t("Bewertung abgeben")}</SubmitButton></div>
            </form>
          )}
          {myRating && (
            <div className="stack">
              <p className="flush"><strong>{t("Ihre Bewertung für {org}", { org: otherName })}</strong> <span className="stars"><StarMark /> <b>{avgText(myRating.stars)}</b></span></p>
              <p className="flush price-note">{RATING_CATEGORIES[myRateRole].map((k) => `${t(RATING_CATEGORY_LABEL[k])} ${myRating[k] ?? "–"}`).join(" · ")}</p>
              {myRating.comment && <p className="flush">„{myRating.comment}“</p>}
              {!myRating.visible && rateDeadline && <p className="flush price-note">{t("Sichtbar, sobald {org} ebenfalls bewertet hat, spätestens am {date}.", { org: otherName, date: f.date(rateDeadline) })}</p>}
              {myRating.reply && (
                <p className="flush">{t("Antwort von {org}:", { org: otherName })} „{myRating.reply}“</p>
              )}
              {myRating.reply && !myRating.reportedByMe && (
                <form action={reportRatingAction} className="inline">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="ratingId" value={myRating.id} />
                  <input name="reason" placeholder={t("Grund, optional")} aria-label={t("Grund der Meldung")} maxLength={500} />
                  <SubmitButton className="secondary">{t("Antwort melden")}</SubmitButton>
                </form>
              )}
            </div>
          )}
          {theirRating && (
            <div className="stack">
              <p className="flush"><strong>{t("{org} hat Sie bewertet", { org: otherName })}</strong> <span className="stars"><StarMark /> <b>{avgText(theirRating.stars)}</b></span></p>
              <p className="flush price-note">{RATING_CATEGORIES[theirRateRole].map((k) => `${t(RATING_CATEGORY_LABEL[k])} ${theirRating[k] ?? "–"}`).join(" · ")}</p>
              {theirRating.comment && <p className="flush">„{theirRating.comment}“</p>}
              {theirRating.reply && <p className="flush">{t("Ihre Antwort:")} „{theirRating.reply}“</p>}
              {!theirRating.reply && !theirRating.commentHiddenAt && canManageBooking && (
                <form action={replyRatingAction} className="stack">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="ratingId" value={theirRating.id} />
                  <label>{t("Antworten, einmal möglich")}<textarea name="reply" rows={2} maxLength={300} required /></label>
                  <div><SubmitButton className="secondary">{t("Antwort senden")}</SubmitButton></div>
                </form>
              )}
              {theirRating.comment && !theirRating.reportedByMe && (
                <form action={reportRatingAction} className="inline">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="ratingId" value={theirRating.id} />
                  <input name="reason" placeholder={t("Grund, optional")} aria-label={t("Grund der Meldung")} maxLength={500} />
                  <SubmitButton className="secondary">{t("Kommentar melden")}</SubmitButton>
                </form>
              )}
            </div>
          )}
          <p className="price-note">{t("Kommentare und Antworten sehen nur Sie und {org}. Andere Betriebe sehen nur den Sterne-Schnitt, ab 3 Bewertungen.", { org: otherName })}</p>
        </section>
      )}

      {role === "requester" && r.status === "OPEN" && r.visibility === "MARKET" && (
        <section className="card">
          <h2>{t("Wer sieht diesen Auftrag?")}</h2>
          <p>
            <Badge status={r.audience === "MARKET" ? "VERIFIED" : "PENDING"}>
              {t(r.audience === "OWN" ? "Nur Ihr Betrieb" : r.audience === "PARTNERS" ? "Ihre Partner" : "Gesamte Börse")}
            </Badge>
            {r.audience !== "MARKET" && r.escalateAfterMinutes != null && (
              <> {t("Automatisch weiter am {time}", { time: f.dateTime(new Date(r.audienceSince.getTime() + r.escalateAfterMinutes * 60_000)) })}</>
            )}
          </p>
          <ShareLink
            url={appUrl(`/a/${r.shareToken}`)}
            text={t("Fahrt abzugeben: {route}, {pickup}, {pax} Pers., {price}. Details und Übernehmen:", {
              route: `${t(placeName(r.pickupPlaceId))} → ${t(placeName(r.dropoffPlaceId))}`,
              pickup: f.dateTime(r.pickupAt),
              pax: r.passengers,
              price: r.priceCents != null ? `${t(r.priceMode === "FIXED" ? "Festpreis" : "Richtpreis")} ${f.money(r.priceCents)}` : t("Preis auf Anfrage"),
            })}
            label={t("In WhatsApp-Gruppe teilen")}
            copied={t("Link kopiert")}
            whatsapp={t("WhatsApp")}
          />
          <p className="price-note">{t("Wer den Link öffnet, sieht Strecke, Zeit und Preis ohne Anmeldung, aber keine Adressen und keine Fahrgastdaten.")}</p>
          {r.audience !== "MARKET" && (
            <form action={setEscalationAction} className="actions-row">
              <input type="hidden" name="requestId" value={r.id} />
              <label>{t("Automatisch weitergeben nach")}<EscalateSelect name="escalateAfterMinutes" value={r.escalateAfterMinutes} /></label>
              <SubmitButton className="secondary">{t("Speichern")}</SubmitButton>
            </form>
          )}
          <div className="actions-row">
            {actorCan(actor, "jobs.accept") && (
              <form action={takeOwnRequestAction}>
                <input type="hidden" name="requestId" value={r.id} />
                <SubmitButton className="accent">{t("Selbst fahren")}</SubmitButton>
              </form>
            )}
            {r.audience !== "MARKET" && (
              <form action={advanceAudienceAction}>
                <input type="hidden" name="requestId" value={r.id} />
                <SubmitButton className="secondary">{t(r.audience === "OWN" ? "Jetzt an Partner weitergeben" : "Jetzt an die ganze Börse")}</SubmitButton>
              </form>
            )}
          </div>
        </section>
      )}

      {role === "requester" && r.status === "OPEN" && (
        <form action={cancelTransferRequestAction} className="gap-bottom">
          <input type="hidden" name="requestId" value={r.id} />
          <SubmitButton className="danger" confirm={{ title: t("Auftrag zurückziehen?"), text: `${tripLine} ${t("Offene Angebote verfallen. Das lässt sich nicht zurücknehmen.")}`, yes: t("Auftrag zurückziehen"), no: t("Abbrechen") }}>{t("Auftrag zurückziehen")}</SubmitButton>
        </form>
      )}

      {chat && chat.threads.length > 0 && (
        <section className="card stack" id="nachrichten">
          <h2>{t("Nachrichten")}</h2>
          {chat.role === "counterpart" && chat.threads[0].messages.length === 0 && (
            <p className="muted">{t("Rückfragen zum Auftrag stellen Sie hier direkt dem Auftraggeber.")}</p>
          )}
          {chat.threads.map((th) => (
            <div key={th.threadOrgId} className="stack">
              {th.withName && <h3>{th.withName}</h3>}
              {th.messages.length > 0 && (
                <ol className="timeline">
                  {th.messages.map((m) => (
                    <li key={m.id}>
                      <time dateTime={m.createdAt.toISOString()}>{f.dateTime(m.createdAt)}</time>
                      <span><strong>{chat.names.get(m.senderOrgId)}</strong>: {m.body}</span>
                    </li>
                  ))}
                </ol>
              )}
              {chat.canWrite && (
                <form action={sendMessageAction} className="stack">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input type="hidden" name="threadOrgId" value={th.threadOrgId} />
                  <textarea name="body" rows={2} maxLength={1000} required aria-label={t("Nachricht")} placeholder={t("Nachricht schreiben")} />
                  <div><SubmitButton className="secondary">{t("Senden")}</SubmitButton></div>
                </form>
              )}
            </div>
          ))}
        </section>
      )}

      {booking && (bookingDocs.length > 0 || canDocs) && (
        <section className="card stack">
          <h2>{t("Dokumente")}</h2>
          {bookingDocs.length > 0 && (
            <ul className="plain-list">
              {bookingDocs.map((d) => (
                <li key={d.id}>
                  <a href={`/api/booking-documents/${d.id}`}>{d.title}</a>{" "}
                  <small className="muted">{orgName(d.uploadedOrgId)} · {f.dateTime(d.createdAt)}</small>
                </li>
              ))}
            </ul>
          )}
          {canDocs && bookingDocs.length < 10 && (
            <form action={uploadBookingDocumentAction} className="stack">
              <input type="hidden" name="requestId" value={r.id} />
              <input type="hidden" name="bookingId" value={booking.id} />
              <div className="fields">
                <label>{t("Bezeichnung")}<input name="title" maxLength={160} placeholder={t("z. B. Voucher, Flugticket")} /></label>
                <label>{t("Datei")}{" "}<small>{t("PDF, PNG oder JPEG, max. 5 MB")}</small><input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required /></label>
              </div>
              <div><SubmitButton className="secondary">{t("Hochladen")}</SubmitButton></div>
            </form>
          )}
        </section>
      )}

      {events.length > 0 && (
        <section className="card">
          <h2>{t("Verlauf")}</h2>
          <ol className="timeline">
            {events.map((e) => {
              const d = (e.data ?? {}) as { note?: string; amountCents?: number; changed?: string[] };
              return (
                <li key={e.id}>
                  <time dateTime={e.createdAt.toISOString()}>{f.dateTime(e.createdAt)}</time>
                  <span>
                    {t(EVENT_LABEL[e.type] ?? e.type)} · {orgName(e.actorOrgId)}
                    {typeof d.amountCents === "number" ? `, ${f.money(d.amountCents)}` : ""}
                    {d.changed?.length ? <span className="price-note">{d.changed.map((k) => t(REQUEST_FIELD_LABEL[k] ?? k)).join(", ")}</span> : null}
                    {d.note ? <span className="price-note">„{d.note}“</span> : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      {role === "market" && r.status === "OPEN" && (
        <div className="act-bar">
          <span><strong>{r.priceCents ? f.money(r.priceCents) : t("offen")}</strong> <span className="price-note">{t(priceStateLabel(r.priceMode))}</span></span>
          <a href="#aktion" className="btn accent">{r.priceMode === "FIXED" ? t("Übernehmen") : t("Angebot abgeben")}</a>
        </div>
      )}
    </AppShell>
  );
}
