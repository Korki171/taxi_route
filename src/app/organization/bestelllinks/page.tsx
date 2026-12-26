import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { AppShell } from "@/components/AppShell";
import { PlaceSelect } from "@/components/market";
import { SectionTabs } from "@/components/SectionTabs";
import { ShareLink } from "@/components/ShareLink";
import { SubmitButton } from "@/components/SubmitButton";
import { Flash, type SP } from "@/components/ui";
import { placeName } from "@/lib/places";
import { actorCan } from "@/server/authz/context";
import { appUrl } from "@/server/email";
import { getI18n } from "@/server/i18n";
import { listOrderLinks, MAX_ORDER_LINKS } from "@/server/services/order-links";
import { requireOrgActor } from "@/server/web";
import { createOrderLinkAction, revokeOrderLinkAction } from "../../actions";

const AUDIENCE = { MARKET: "Gesamte Börse", PARTNERS: "Erst meine Partner", OWN: "Erst mein Betrieb" } as const;

export default async function OrderLinksPage({ searchParams }: { searchParams: SP }) {
  const { t } = await getI18n();
  const actor = await requireOrgActor();
  if (!actorCan(actor, "org.update") || !actorCan(actor, "transfers.request")) redirect("/organization");
  const links = await listOrderLinks(actor);
  return (
    <AppShell actor={actor}>
      <SectionTabs actor={actor} area="org" current="/organization/bestelllinks" />
      <h1>{t("Bestelllinks")}</h1>
      <p className="sub">{t("Ein fester Link oder QR-Code, zum Beispiel für die Rezeption. Wer ihn öffnet, bestellt eine Fahrt ohne Anmeldung. Auftraggeber sind Sie.")}</p>
      <Flash searchParams={await searchParams} />
      {links.map((l) => {
        const url = appUrl(`/bestellen/${l.token}`);
        const qr = `data:image/svg+xml,${encodeURIComponent(renderSVG(url, { ecc: "M", border: 4 }))}`;
        return (
          <section key={l.id} className="card order-link">
            <img src={qr} width={160} height={160} alt={t("QR-Code für {link}", { link: l.label })} />
            <div className="stack">
              <h2>{l.label}</h2>
              <p className="muted flush">{t(placeName(l.placeId))}, {l.address}<br />{l.email} · {t(AUDIENCE[l.audience])} · {t("{n} Bestellungen", { n: l._count.requests })}</p>
              <p className="order-url"><a href={url} target="_blank" rel="noopener">{url}</a></p>
              <ShareLink url={url} text={t("Fahrt bestellen: {link}", { link: l.label })} label={t("Link teilen")} copied={t("Link kopiert")} whatsapp={t("WhatsApp")} />
              <div className="actions-row">
                <a className="btn secondary" href={qr} download="bestelllink-qr.svg">{t("QR-Code herunterladen")}</a>
                <details className="more-actions">
                  <summary>{t("Link abschalten")}</summary>
                  <form action={revokeOrderLinkAction} className="stack gap-top">
                    <input type="hidden" name="id" value={l.id} />
                    <p>{t("Der Link und gedruckte QR-Codes funktionieren danach nie wieder. Schon bestellte Fahrten bleiben bestehen.")}</p>
                    <div><SubmitButton className="danger">{t("Endgültig abschalten")}</SubmitButton></div>
                  </form>
                </details>
              </div>
            </div>
          </section>
        );
      })}
      {links.length < MAX_ORDER_LINKS && (
        <section className="card">
          <h2>{t("Neuer Bestelllink")}</h2>
          <form action={createOrderLinkAction} className="stack">
            <div className="fields">
              <label>{t("Name auf dem Formular")}<input name="label" required minLength={2} maxLength={80} placeholder={t("z. B. Hotel Post, Rezeption")} /></label>
              <label>{t("Ort")}<PlaceSelect name="placeId" required /></label>
              <label>{t("Genaue Adresse")}<input name="address" required minLength={5} maxLength={200} /></label>
              <label>{t("E-Mail für Bestätigungen")}<input name="email" type="email" required /></label>
            </div>
            <fieldset>
              <legend>{t("Wer sieht den Auftrag zuerst?")}</legend>
              <div className="choice">
                {Object.entries(AUDIENCE).map(([k, v]) => <label key={k}><input type="radio" name="audience" value={k} defaultChecked={k === "MARKET"} />{t(v)}</label>)}
              </div>
              <p className="price-note">{t("Zuerst sieht nur der gewählte Kreis den Auftrag. Übernimmt niemand, geht er automatisch an Ihre Partner und dann an die ganze Börse. Partner und die übliche Frist pflegen Sie unter „Unternehmen“.")}</p>
            </fieldset>
            <div><SubmitButton className="accent">{t("Bestelllink anlegen")}</SubmitButton></div>
          </form>
        </section>
      )}
    </AppShell>
  );
}
