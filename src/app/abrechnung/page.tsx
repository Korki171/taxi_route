import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Route } from "@/components/market";
import { type SP } from "@/components/ui";
import { localeTag } from "@/lib/format";
import { getI18n } from "@/server/i18n";
import { monthlyBilling } from "@/server/services/billing";
import { requireOrgActor } from "@/server/web";

export default async function BillingPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const actor = await requireOrgActor();
  if (actor.org.role === "DRIVER") redirect("/fahrer");
  const { t, f, locale } = await getI18n();
  const b = await monthlyBilling(actor, sp.monat);
  const monthName = (m: string, year = true) =>
    new Intl.DateTimeFormat(localeTag(locale), { month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));

  return (
    <AppShell actor={actor}>
      <p className="back"><Link href="/dashboard">← {t("Übersicht")}</Link></p>
      <div className="head-row">
        <h1>{t("Abrechnung")} {monthName(b.month)}</h1>
        <p className="period">
          <Link href={`/abrechnung?monat=${b.prev}`} className="btn secondary">← {monthName(b.prev, false)}</Link>
          <Link href={`/abrechnung?monat=${b.next}`} className="btn secondary">{monthName(b.next, false)} →</Link>
        </p>
      </div>
      <p className="sub">{t("Alle abgeschlossenen Fahrten mit anderen Unternehmen, nach Partner sortiert. Als Grundlage für Ihre Rechnungen.")}</p>

      <section className="band" aria-label={t("Abrechnung")}>
        <ul className="band-figures">
          <li><span className="fig">{f.money(b.takenCents)}</span><span className="fig-label">{t("für Fahrten, die Sie gefahren sind")}</span></li>
          <li><span className="fig">{f.money(b.handedCents)}</span><span className="fig-label">{t("für Fahrten, die andere für Sie gefahren sind")}</span></li>
          <li><span className="fig">{b.trips}</span><span className="fig-label">{t("abgeschlossene Fahrten")}</span></li>
        </ul>
      </section>

      {b.trips === 0 ? <p className="empty">{t("In diesem Monat gibt es keine abgeschlossenen Fahrten mit anderen Unternehmen.")}</p> : (
        <>
          {/* Download: ein Link der App-Navigation würde die Datei als Seite laden */}
          <p><a href={`/api/abrechnung?monat=${b.month}`} className="btn" download>{t("Als CSV für Excel laden")}</a></p>
          {b.partners.map((p) => (
            <section key={p.id} className="card">
              <div className="head-row">
                <h2>{p.name}</h2>
                <span className="muted">
                  {[p.takenCents > 0 && t("Sie bekommen {amount}", { amount: f.money(p.takenCents) }), p.handedCents > 0 && t("{org} bekommt {amount}", { org: p.name, amount: f.money(p.handedCents) })].filter(Boolean).join(" · ")}
                </span>
              </div>
              <div className="table-wrap">
                <table className="responsive">
                  <thead><tr><th>{t("Fahrt")}</th><th>{t("Abholung")}</th><th>{t("Gefahren von")}</th><th className="num">{t("Fahrpreis")}</th><th className="num">{t("Abgabe-Anteil")}</th><th className="num">{t("Für den Fahrbetrieb")}</th></tr></thead>
                  <tbody>
                    {p.trips.map((x) => (
                      <tr key={x.requestId}>
                        <td><Link href={`/boerse/auftrag/${x.requestId}`}><Route from={x.pickupPlaceId} to={x.dropoffPlaceId} /></Link>{x.reference && <span className="price-note">{x.reference}</span>}</td>
                        <td data-label={t("Abholung")}>{f.dateTime(x.pickupAt)}</td>
                        <td data-label={t("Gefahren von")}>{x.side === "taken" ? t("Ihr Unternehmen") : p.name}</td>
                        <td className="num" data-label={t("Fahrpreis")}>{f.money(x.priceCents)}</td>
                        <td className="num" data-label={t("Abgabe-Anteil")}>{x.shareCents > 0 ? f.money(x.shareCents) : "–"}</td>
                        <td className="num price-fixed">{f.money(x.driverCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </>
      )}
      <p className="price-note">{t("Die Beträge gelten, wenn der Auftraggeber beim Gast kassiert. Hat der Fahrer kassiert, bleibt nur der Abgabe-Anteil offen. Stornos und nicht erschienene Gäste stehen nicht in der Liste. Transferborsa stellt keine Rechnungen aus und zieht kein Geld ein.")}</p>
    </AppShell>
  );
}
