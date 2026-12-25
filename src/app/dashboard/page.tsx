import { redirect } from "next/navigation";
import Link from "next/link";
import { DOCUMENT_LABELS, expiringDocuments } from "@/server/services/verification-rules";
import { db } from "@/lib/db";
import { AgencyOverview } from "@/components/AgencyOverview";
import { AppShell } from "@/components/AppShell";
import { Route } from "@/components/market";
import { Badge, Flash, type SP } from "@/components/ui";
import {
  BOOKING_STATUS_LABEL,
  CAPABILITY_LABEL,
  ORG_STATUS_LABEL,
  ORG_TYPE_LABEL,
  RIDE_KIND_LABEL,
  VERIFICATION_LABEL,
  overallVerification,
} from "@/lib/labels";
import { actorCan } from "@/server/authz/context";
import { decide, type Permission } from "@/server/authz/permissions";
import { authzInput } from "@/server/authz/context";
import { localeTag } from "@/lib/format";
import { getI18n } from "@/server/i18n";
import { listBookings, listIncomingQuotes, listInvitations, listOwnRequests, searchBoard } from "@/server/services/marketplace";
import { listOpenTenders } from "@/server/services/tenders";
import { requireOrgActor } from "@/server/web";

const FEATURES: { permission: Permission; label: string }[] = [
  { permission: "transfers.request", label: "Transferanfragen erstellen und Angebote einholen" },
  { permission: "bookings.manage", label: "Buchungen verwalten" },
  { permission: "fleet.manage", label: "Fahrzeuge verwalten" },
  { permission: "capacity.publish", label: "Freie Kapazitäten und Rückfahrten anbieten" },
  { permission: "jobs.accept", label: "Aufträge anderer Unternehmen übernehmen" },
  { permission: "quotes.submit", label: "Preisangebote abgeben" },
];

type Figure = { n: number; label: string; href: string; hot?: boolean };

/** Kalendertag in Wien als Schlüssel (JJJJ-MM-TT). */
const dayKey = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna" }).format(x);
/** Monate, in denen in Tirol kaum Skitransfers laufen (Nebensaison). */
const OFF_SEASON_MONTHS = [4, 5, 6, 9, 10, 11];

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const actor = await requireOrgActor();
  // Fahrer brauchen keine Unternehmensübersicht, nur ihre Fahrten.
  if (actor.org.role === "DRIVER") redirect("/fahrer");
  const { t, f, locale } = await getI18n();
  const org = await db.organization.findUniqueOrThrow({
    where: { id: actor.org.id },
    include: {
      capabilities: { orderBy: { capability: "asc" } },
      _count: { select: { documents: true, memberships: true } },
    },
  });
  const overall = overallVerification(org.status, org.capabilities);
  const expiring = await expiringDocuments(org.id);
  // Reisebüros, Hotels und Veranstalter: sie stellen nur ein, fahren nicht selbst
  const isAgency = org.type !== "TRANSPORT_COMPANY";
  const input = authzInput(actor);
  const canMarket = actorCan(actor, "jobs.accept");
  const canRequest = actorCan(actor, "transfers.request");
  // Reine Auftraggeber (Reisebüros) bekommen die Transferübersicht statt der Börsenansicht.
  const agencyMode = canRequest && !canMarket;

  const [market, invitations, incoming, ownOpen, upcoming, tenders] = await Promise.all([
    canMarket ? searchBoard(actor, {}) : null,
    canMarket ? listInvitations(actor) : null,
    actorCan(actor, "bookings.manage") ? listIncomingQuotes(actor) : null,
    canRequest ? listOwnRequests(actor, ["OPEN"]) : null,
    actorCan(actor, "org.read") ? listBookings(actor, "both", ["CONFIRMED", "IN_PROGRESS"]) : [],
    canMarket ? listOpenTenders(actor) : null,
  ]);

  // Zahlen im Navy-Feld: jede führt zur Ansicht, in der man sie abarbeitet.
  const figures: Figure[] = [];
  if (invitations) figures.push({ n: invitations.length, label: t("Direktanfragen an Ihr Unternehmen"), href: "/boerse?view=anfragen", hot: invitations.length > 0 });
  if (incoming) figures.push({ n: incoming.length, label: t("Angebote warten auf Ihre Entscheidung"), href: "/boerse?view=angebote", hot: incoming.length > 0 });
  if (market) figures.push({ n: market.length, label: t("offene Aufträge anderer Unternehmen in der Börse"), href: "/boerse" });
  if (ownOpen) figures.push({ n: ownOpen.length, label: t("eigene Aufträge noch nicht vergeben"), href: "/boerse?view=meine" });
  if (canMarket || canRequest) figures.push({ n: upcoming.length, label: t("bestätigte Fahrten stehen an"), href: canMarket ? "/boerse?view=uebernommen" : "/boerse?view=meine" });
  const next = upcoming.slice(0, 5);
  const needsReview = org.capabilities.some((c) => c.status === "UNVERIFIED" || c.status === "REJECTED");
  // Was eine Entscheidung braucht: Direktanfragen an das Unternehmen und Angebote auf eigene Aufträge
  const decisions = [
    ...(invitations ?? []).map((i) => ({
      key: `i-${i.id}`, at: i.request.pickupAt, from: i.request.pickupPlaceId, to: i.request.dropoffPlaceId,
      href: `/boerse/auftrag/${i.request.id}`, action: t("Antworten"),
      note: `${t("Direktanfrage von {org}", { org: i.request.requesterOrg.name })} · ${f.dateTime(i.request.pickupAt)}`,
    })),
    ...(incoming ?? []).map((q) => ({
      key: `q-${q.id}`, at: q.request.pickupAt, from: q.request.pickupPlaceId, to: q.request.dropoffPlaceId,
      href: `/boerse/auftrag/${q.request.id}`, action: t("Angebot prüfen"),
      note: `${t("{org} bietet {price}", { org: q.providerOrg.name, price: f.money(q.amountCents) })} · ${f.dateTime(q.request.pickupAt)}`,
    })),
  ].sort((x, y) => x.at.getTime() - y.at.getTime());
  // Wochenplan: Fahrten der nächsten 7 Tage je Tag, getrennt nach selbst gefahren und abgegeben
  const now = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getTime() + i * 86_400_000);
    const key = dayKey(day);
    const rides = upcoming.filter((b) => dayKey(b.request.pickupAt) === key);
    return {
      key,
      label: i === 0 ? t("Heute") : i === 1 ? t("Morgen") : new Intl.DateTimeFormat(localeTag(locale), { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Vienna" }).format(day),
      rides: rides.map((b) => ({ id: b.id, kind: b.request.kind, own: b.providerOrgId === actor.org.id })),
      own: rides.filter((b) => b.providerOrgId === actor.org.id).length,
      handedOff: rides.filter((b) => b.providerOrgId !== actor.org.id).length,
    };
  });
  const weekMax = Math.max(1, ...week.map((w) => w.own + w.handedOff));
  // Ganzjahresgeschäft: offene Aufträge außerhalb der Flughafentransfers und Saisonausschreibungen
  const kindCounts = Object.keys(RIDE_KIND_LABEL)
    .filter((k) => k !== "AIRPORT")
    .map((k) => ({ kind: k, n: (market ?? []).filter((r) => r.kind === k).length }))
    .filter((x) => x.n > 0);
  const offSeason = OFF_SEASON_MONTHS.includes(Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Europe/Vienna" }).format(now)));
  const blocked = FEATURES.filter((x) => !isAgency || x.permission === "transfers.request" || x.permission === "bookings.manage").map((x) => ({ ...x, ...decide(input, x.permission) })).filter((x) => !x.allowed);
  const allClear = blocked.length === 0 && org.capabilities.every((c) => c.status === "VERIFIED");

  return (
    <AppShell actor={actor}>
      <h1>{org.name}</h1>
      <p className="sub">
        {t(ORG_TYPE_LABEL[org.type])} · <Badge status={org.status}>{t(ORG_STATUS_LABEL[org.status])}</Badge>{" "}
        <span className={`badge ${overall.tone}`}>{t(overall.label)}</span>
      </p>
      <Flash searchParams={sp} />
      {expiring.map((d) => (
        <p key={d.id} className="flash error">
          {t(d.validUntil! <= new Date() ? "{doc} ist abgelaufen" : "{doc} läuft am {date} ab", { doc: t(DOCUMENT_LABELS[d.type]), date: f.date(d.validUntil) })}.{" "}
          <Link href="/organization/documents">{t("Neues Dokument hochladen")}</Link>
        </p>
      ))}

      {figures.length > 0 ? (
        <section className="band" aria-label={t("Auftragsbörse")}>
          <ul className="band-figures">
            {figures.map((x) => (
              <li key={x.href + x.label} className={x.hot ? "hot" : undefined}>
                <Link href={x.href}>
                  <span className={x.hot ? "fig hot" : "fig"}>{x.n}</span>
                  <span className="fig-label">{x.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="band-actions">
            {canRequest && <Link href="/boerse/neu" className="btn accent">{t("Auftrag einstellen")}</Link>}
            {agencyMode
              ? <Link href="/boerse?view=meine" className="btn secondary">{t("Meine Aufträge")}</Link>
              : <Link href="/boerse" className={canRequest ? "btn secondary" : "btn accent"}>{t("Zur Börse")}</Link>}
            {actorCan(actor, "capacity.publish") && <Link href="/flotte#fahrt" className="btn secondary">{t("Rückfahrt anbieten")}</Link>}
          </div>
        </section>
      ) : (
        <section className="band">
          <p className="band-line">
            {isAgency
              ? t("Sobald Transferborsa Ihren Betrieb freigeschaltet hat, stellen Sie hier Transfers ein und vergleichen Angebote.")
              : t("Sobald Konzession und Versicherung geprüft sind, schalten wir die Börse für Sie frei.")}
          </p>
          {actorCan(actor, "org.update") && (
            <div className="band-actions">
              <Link href={isAgency ? "/organization" : "/organization/documents"} className="btn accent">
                {isAgency ? t("Prüfung beantragen") : t("Konzession und Versicherung hinterlegen")}
              </Link>
            </div>
          )}
        </section>
      )}

      {agencyMode && <AgencyOverview actor={actor} q={sp.q} />}

      {!agencyMode && <div className="split">
        <div className="col">
          {canMarket && (
            <section className="card">
              <div className="head-row">
                <h2>{t("Nächste Fahrten")}</h2>
                {upcoming.length > next.length && <Link href={canMarket ? "/boerse?view=uebernommen" : "/boerse?view=meine"}>{t("Alle {n} ansehen", { n: upcoming.length })}</Link>}
              </div>
              {next.length === 0 ? (
                <p className="empty">{t("Keine bestätigten Fahrten in nächster Zeit.")}</p>
              ) : (
                <table className="responsive">
                  <tbody>
                    {next.map((b) => {
                      const asProvider = b.providerOrgId === actor.org.id;
                      return (
                        <tr key={b.id} className={`ride-row k-${b.request.kind}`}>
                          <td className="nowrap">{f.dateTime(b.request.pickupAt)}</td>
                          <td>
                            <Route from={b.request.pickupPlaceId} to={b.request.dropoffPlaceId} href={`/boerse/auftrag/${b.request.id}`} />
                            <span className="price-note">{asProvider ? t("für {org}", { org: b.requesterOrg.name }) : t("fährt {org}", { org: b.providerOrg.name })} · {t("{n} Pers.", { n: b.request.passengers })}</span>
                          </td>
                          <td className="num price-fixed">{f.money(b.agreedPriceCents)}</td>
                          <td className="nowrap"><Badge status={b.status}>{t(BOOKING_STATUS_LABEL[b.status])}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </section>
          )}

          {(canMarket || canRequest) && (
            <section className="card">
              <div className="head-row">
                <h2>{t("Wochenplan")}</h2>
                {actorCan(actor, "capacity.publish") && <Link href="/flotte#fahrt">{t("Freies Fahrzeug anbieten")}</Link>}
              </div>
              <ol className="week" aria-label={t("Fahrten der nächsten 7 Tage")}>
                {week.map((w) => (
                  <li key={w.key} className={w.own + w.handedOff === 0 ? "free-day" : undefined}>
                    <span className="week-day">{w.label}</span>
                    <span className="week-bar" aria-hidden="true">
                      {w.rides.map((r) => <span key={r.id} className={`k-${r.kind}${r.own ? "" : " handed"}`} style={{ width: `${100 / weekMax}%` }} />)}
                    </span>
                    <span className="week-n">
                      {w.own + w.handedOff === 0
                        ? t("frei")
                        : [w.own ? t("{n} selbst", { n: w.own }) : null, w.handedOff ? t("{n} abgegeben", { n: w.handedOff }) : null].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="price-note">{t("Freie Tage füllen: Rückfahrt oder freies Fahrzeug anbieten, Partner sehen es sofort.")}</p>
            </section>
          )}

          {(canMarket || canRequest) && (
            <section className="card">
              <h2>{t("Aufträge das ganze Jahr")}</h2>
              <p className="flush">
                {offSeason
                  ? t("Nebensaison: Jetzt laufen vor allem Ausflüge, Firmen- und Eventfahrten, Hochzeiten sowie Schul- und Vereinsfahrten. Stellen Sie solche Fahrten ein oder übernehmen Sie sie von Kollegen.")
                  : t("Neben den Flughafentransfers laufen Ausflüge, Firmen- und Eventfahrten, Hochzeiten sowie Schul- und Vereinsfahrten über die Börse.")}
              </p>
              {canMarket && (
                <ul className="steps gap-top">
                  {kindCounts.map((x) => (
                    <li key={x.kind} className={`kind-line k-${x.kind}`}>
                      <span>{t(RIDE_KIND_LABEL[x.kind as keyof typeof RIDE_KIND_LABEL])}</span>
                      <Link href={`/boerse?view=markt&kind=${x.kind}`}>{x.n === 1 ? t("1 offener Auftrag") : t("{n} offene Aufträge", { n: x.n })}</Link>
                    </li>
                  ))}
                  <li>
                    <span>{t("Saison- und Gruppentransfers (Ausschreibungen)")}</span>
                    <Link href="/boerse?view=ausschreibungen">{tenders && tenders.length > 0 ? t("{n} offen", { n: tenders.length }) : t("Ansehen")}</Link>
                  </li>
                </ul>
              )}
              <div className="inline gap-top">
                {canRequest && <Link href="/boerse/neu?kind=EXCURSION" className="btn secondary">{t("Ausflug einstellen")}</Link>}
                {canRequest && <Link href="/boerse/neu?kind=EVENT" className="btn secondary">{t("Eventfahrt einstellen")}</Link>}
                {canRequest && <Link href="/boerse/ausschreibung/neu" className="btn secondary">{t("Saisonvertrag ausschreiben")}</Link>}
              </div>
            </section>
          )}

          <section className="card">
            <h2>{t("Nächste Schritte")}</h2>
            <ul className="steps">
              {(canMarket || canRequest) && (
                <li>
                  <span>{t("Umsatz, Fahrten und häufigste Strecken")}</span>
                  <Link href="/statistik">{t("Auswertung")}</Link>
                </li>
              )}
              {(canMarket || canRequest) && (
                <li>
                  <span>{t("Was Sie mit Partnern abrechnen, Monat für Monat")}</span>
                  <Link href="/abrechnung">{t("Abrechnung")}</Link>
                </li>
              )}
              <li>
                <span>{t("Teammitglieder: {n}", { n: org._count.memberships })}</span>
                <Link href="/organization/members">{t("Team verwalten")}</Link>
              </li>
              {!isAgency && (
                <li>
                  <span>{t("Hochgeladene Nachweise: {n}", { n: org._count.documents })}</span>
                  <Link href="/organization/documents">{t("Konzession und Versicherung hinterlegen")}</Link>
                </li>
              )}
              {needsReview && (
                <li>
                  <span>{t("Prüfung beantragen unter")} {t("Unternehmen")}</span>
                  <Link href="/organization">{t("Unternehmen")}</Link>
                </li>
              )}
            </ul>
          </section>
        </div>

        <div className="col">
          {(invitations || incoming) && (
            <section className="card">
              <div className="head-row">
                <h2>{t("Braucht Ihre Entscheidung")}</h2>
                {decisions.length > 5 && <Link href="/boerse?view=anfragen">{t("Alle {n} ansehen", { n: decisions.length })}</Link>}
              </div>
              {decisions.length === 0 ? (
                <p className="empty">{t("Nichts offen. Neue Direktanfragen und Angebote erscheinen hier.")}</p>
              ) : (
                <ul className="steps">
                  {decisions.slice(0, 5).map((d) => (
                    <li key={d.key}>
                      <span>
                        <Route from={d.from} to={d.to} href={d.href} />
                        <span className="price-note">{d.note}</span>
                      </span>
                      <Link href={d.href} className="nowrap">{d.action}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="card">
            <h2>{t("Prüfung und Freischaltung")}</h2>
            {allClear ? (
              <p className="flush">
                <Badge status="VERIFIED">{t("Geprüft")}</Badge>{" "}
                {org.capabilities.map((c) => t(c.capability === "TRANSPORT_PROVIDER" ? "Beförderung" : "Auftraggeber")).join(" · ")}
              </p>
            ) : (
              <table>
                <tbody>
                  {org.capabilities.map((c) => (
                    <tr key={c.id}>
                      <td>{t(CAPABILITY_LABEL[c.capability])}</td>
                      <td className="num"><Badge status={c.status}>{t(VERIFICATION_LABEL[c.status])}</Badge></td>
                    </tr>
                  ))}
                  {blocked.map((x) => (
                    <tr key={x.permission}>
                      <td>{t(x.label)}</td>
                      <td className="num"><span className="muted wrap">{t(x.reason)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!isAgency && <p className="price-note">{t("Eine Verifizierung bestätigt nicht automatisch jede Strecke oder Beförderungsart. Strecken- und grenzüberschreitende Berechtigungen werden gesondert geprüft.")}</p>}
            {actorCan(actor, "org.update") && <p className="flush"><Link href="/organization">{t("Unternehmensdaten und Prüfung verwalten")}</Link></p>}
          </section>
        </div>
      </div>}
    </AppShell>
  );
}
