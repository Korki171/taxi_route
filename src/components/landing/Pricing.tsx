import Link from "next/link";
import "./landing.css";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { PLANS } from "@/lib/plans";
import { getI18n } from "@/server/i18n";

/** Öffentliche Preisseite: drei Tarife, Auftraggeber kostenlos. */
export async function Pricing() {
  const { t, f } = await getI18n();
  return (
    <div className="hp">
      <SiteHeader path="/preise" />
      <main>
        <section className="hp-pr-head" aria-labelledby="hp-pr-title">
          <h1 id="hp-pr-title">{t("Preise")}</h1>
          <p className="hp-in">{t("Ein fester Monatspreis für Taxi- und Transferunternehmen. Für Reisebüros und Hotels ist Transferborsa kostenlos.")}</p>
        </section>

        <section className="hp-plans" aria-labelledby="hp-pr-plans">
          <h2 id="hp-pr-plans">{t("Für Taxi- und Transferunternehmen")}</h2>
          <ul>
            {PLANS.map((p) => (
              <li key={p.id} className="hp-plan">
                <h3>{p.name}</h3>
                <p className="hp-plan-price">{f.money(p.priceCents)} <span>{t("netto pro Monat")}</span></p>
                <p>{t(p.summary)}</p>
                <ul>{p.features.map((x) => <li key={x}>{t(x)}</li>)}</ul>
                <Link href="/register?type=TRANSPORT_COMPANY" className="hp-btn" aria-label={t("Mit Tarif {name} registrieren", { name: p.name })}>{t("Registrieren")}</Link>
              </li>
            ))}
          </ul>
          <ul className="hp-plan-notes">
            <li>{t("Alle Preise netto, zuzüglich Umsatzsteuer.")}</li>
            <li>{t("Abrechnung monatlich per Rechnung.")}</li>
            <li>{t("Wächst Ihre Flotte, wechseln Sie in den nächsten Tarif.")}</li>
          </ul>
        </section>

        <section className="hp-free" aria-labelledby="hp-pr-free">
          <h2 id="hp-pr-free">{t("Reisebüros und Hotels")}: 0 €</h2>
          <div>
            <p>{t("Transfers anfragen, Angebote vergleichen und buchen ist für Auftraggeber kostenlos. Bezahlt wird nur die Fahrt selbst, direkt an das ausführende Unternehmen.")}</p>
            <Link href="/register?type=TRAVEL_AGENCY" className="hp-btn">{t("Als Reisebüro registrieren")}</Link>
            <Link href="/login" className="hp-link">{t("Bereits registriert? Anmelden")}</Link>
          </div>
        </section>
      </main>
      <SiteFooter t={t} loggedIn={false} />
    </div>
  );
}
