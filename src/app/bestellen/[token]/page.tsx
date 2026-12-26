import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LangSwitch } from "@/components/LangSwitch";
import { Logo } from "@/components/Logo";
import { PlaceSelect } from "@/components/market";
import { SubmitButton } from "@/components/SubmitButton";
import { Flash, type SP } from "@/components/ui";
import { getI18n } from "@/server/i18n";
import { openOrderLink } from "@/server/services/order-links";
import { orderViaLinkAction } from "../../actions";

export const metadata: Metadata = { title: "Fahrt bestellen · Transferborsa", robots: { index: false, follow: false } };

/** Bestellseite für Rezeption und Büro, ohne Login (Zugang über den geheimen Link oder QR-Code). */
export default async function OrderPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: SP }) {
  const { t } = await getI18n();
  const { token } = await params;
  const sp = await searchParams;
  const link = await openOrderLink(token);
  if (!link) notFound();
  const path = `/bestellen/${token}`;
  const ref = /^TR-\d{6,}$/.test(sp.ref ?? "") ? sp.ref : null;
  return (
    <main className="legal track">
      <div className="legal-top">
        <Link href="/" className="wordmark" aria-label="Transferborsa"><Logo /></Link>
        <LangSwitch path={path} />
      </div>
      <h1>{ref ? t("Bestellung eingegangen") : t("Fahrt bestellen")}</h1>
      <p className="sub">{link.label}</p>
      {ref ? (
        <section className="card stack">
          <h2>{ref}</h2>
          <p>{t("Das ist noch keine Zusage. Sie bekommen eine E-Mail, sobald ein Unternehmen die Fahrt übernimmt.")}</p>
          <p>{t("Änderung oder Storno: bitte bei {owner} melden, {ownerPhone}.", { owner: link.org.name, ownerPhone: link.org.phone })}</p>
          <div><Link href={path} className="btn">{t("Weitere Fahrt bestellen")}</Link></div>
        </section>
      ) : (
        <form action={orderViaLinkAction.bind(null, token)} className="stack">
          <Flash searchParams={sp} />
          <section className="card stack">
            <fieldset>
              <legend>{t("Richtung")}</legend>
              <div className="choice">
                <label><input type="radio" name="direction" value="FROM" defaultChecked />{t("Abfahrt bei uns")}</label>
                <label><input type="radio" name="direction" value="TO" />{t("Ankunft bei uns")}</label>
              </div>
            </fieldset>
            <div className="fields">
              <label>{t("Anderer Ort")}<PlaceSelect name="placeId" required /></label>
              <label>{t("Genaue Adresse dort")} <small>{t("optional")}</small><input name="address" maxLength={200} placeholder={t("z. B. Terminal 2, Ankunft")} /></label>
              <label>{t("Abholung")}<input type="datetime-local" name="pickupAt" required /></label>
              <label>{t("Personen")}<input type="number" name="passengers" min={1} max={60} required defaultValue={2} /></label>
              <label>{t("Fahrgast Name")}<input name="passengerName" required minLength={2} maxLength={120} autoComplete="off" /></label>
              <label>{t("Fahrgast Telefon")} <small>{t("optional")}</small><input name="passengerPhone" type="tel" maxLength={40} autoComplete="off" /></label>
              <label>{t("Preis in €")} <small>{t("optional")}</small><input name="price" inputMode="decimal" placeholder="180,00" /></label>
            </div>
            <p className="price-note">{t("Mit Preis kann ein Unternehmen die Fahrt sofort übernehmen. Ohne Preis holen wir Angebote ein, das dauert länger.")}</p>
          </section>
          <details className="card more-actions">
            <summary>{t("Weitere Angaben (optional)")}</summary>
            <div className="stack gap-top">
              <div className="fields">
                <label>{t("Flugnummer")}<input name="flightNumber" maxLength={12} placeholder={t("LH 2154")} /></label>
                <label>{t("Zimmer oder Referenz")}<input name="clientReference" maxLength={60} /></label>
                <label>{t("Gepäckstücke")}<input type="number" name="luggage" min={0} max={80} defaultValue={2} /></label>
                <label>{t("Skiausrüstung")}<input type="number" name="skiEquipment" min={0} max={60} defaultValue={0} /></label>
                <label>{t("Kindersitze")}<input type="number" name="childSeats" min={0} max={10} defaultValue={0} /></label>
              </div>
              <label>{t("Hinweise zur Abholung")}<textarea name="pickupNotes" rows={2} maxLength={500} placeholder={t("Namensschild, Treffpunkt")} /></label>
            </div>
          </details>
          <div><SubmitButton className="accent">{t("Fahrt bestellen")}</SubmitButton></div>
          <p className="price-note">{t("Name und Telefon des Fahrgasts sehen nur {owner} und das Unternehmen, das die Fahrt übernimmt.", { owner: link.org.name })} <Link href="/datenschutz">{t("Datenschutz")}</Link></p>
        </form>
      )}
    </main>
  );
}
