import { SubmitButton } from "@/components/SubmitButton";
import { EscalateSelect } from "@/components/EscalateSelect";
import { escalationDefault } from "@/server/services/partners";
import type { RideKind } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ProviderPicker } from "@/components/market";
import { OrderFields } from "@/components/OrderFields";
import { Flash, type SP } from "@/components/ui";
import { RIDE_KIND_LABEL } from "@/lib/labels";
import { actorCan } from "@/server/authz/context";
import { listProviderDirectory, MAX_SERIES, requestTemplate } from "@/server/services/marketplace";
import { requireOrgActor } from "@/server/web";
import { createTransferRequestAction } from "../../actions";
import { getI18n } from "@/server/i18n";

export default async function NewRequestPage({ searchParams }: { searchParams: SP }) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const actor = await requireOrgActor();
  if (!actorCan(actor, "transfers.request")) redirect("/boerse?error=" + encodeURIComponent("Ihr Unternehmen ist noch nicht als Auftraggeber freigegeben."));
  const providers = await listProviderDirectory(actor);
  const escalateDefault = await escalationDefault(actor);
  // ?partner=<id> (aus dem Dashboard) wählt ein Unternehmen vor und stellt auf gezielte Anfrage.
  const preselected = sp.partner ? [sp.partner] : [];
  const targeted = !!sp.partner || sp.gezielt === "1";

  // ?vorlage=<id> übernimmt die Angaben eines eigenen Auftrags, &rueck=1 dreht die Strecke um.
  const template = sp.vorlage ? await requestTemplate(actor, sp.vorlage, sp.rueck === "1") : null;

  return (
    <AppShell actor={actor}>
      <p className="back"><Link href="/boerse?view=meine">{t("← Eigene Aufträge")}</Link></p>
      <h1>{t("Transferauftrag einstellen")}</h1>
      <p className="sub">{t("Sichtbar für geprüfte Beförderungsunternehmen. Genaue Adressen und Fahrgastdaten sehen nur Sie und das Unternehmen, das den Auftrag erhält.")}</p>
      <Flash searchParams={sp} />
      {template && <p className="flash">{t("Die Angaben kommen aus Ihrem früheren Auftrag. Bitte die Abholzeit eintragen und den Rest kurz prüfen.")}</p>}
      <form action={createTransferRequestAction} className="stack order-form">
        <OrderFields
          values={template ?? { kind: sp.kind && sp.kind in RIDE_KIND_LABEL ? (sp.kind as RideKind) : undefined, pickupPlaceId: sp.from, dropoffPlaceId: sp.to }}
          price={template ? (template.priceCents ? (template.priceCents / 100).toFixed(2).replace(".", ",") : "") : sp.price}
          priceRequired={template ? template.priceMode === "FIXED" : !targeted}
          open={targeted || !!template}
        >
            <fieldset>
              <legend>{t("Fahrt wiederholen")}</legend>
              <div className="fields">
                <label>{t("Wie oft")}
                  <select name="repeat" defaultValue="">
                    <option value="">{t("Einmalig")}</option>
                    <option value="DAILY">{t("Jeden Tag")}</option>
                    <option value="WEEKDAYS">{t("Montag bis Freitag")}</option>
                    <option value="WEEKLY">{t("Jede Woche")}</option>
                  </select>
                </label>
                <label>{t("Anzahl Fahrten")}<input type="number" name="repeatCount" min={2} max={MAX_SERIES} defaultValue={5} /></label>
              </div>
              <p className="price-note">{t("Bei einer Serie entsteht für jeden Termin ein eigener Auftrag mit denselben Angaben und dem gleichen Preis. Jeden davon können Sie einzeln ändern oder stornieren.")}</p>
            </fieldset>
            <fieldset>
              <legend>{t("Wer sieht den Auftrag zuerst?")}</legend>
              <div className="choice">
                <label><input type="radio" name="audience" value="MARKET" defaultChecked />{t("Gesamte Börse")}</label>
                <label><input type="radio" name="audience" value="PARTNERS" />{t("Erst meine Partner")}</label>
                <label><input type="radio" name="audience" value="OWN" />{t("Erst mein Betrieb")}</label>
              </div>
              <label>{t("Danach automatisch weitergeben nach")}
                <EscalateSelect name="escalateAfterMinutes" value={escalateDefault} />
              </label>
              <p className="price-note">{t("Zuerst sieht nur der gewählte Kreis den Auftrag. Übernimmt niemand, geht er automatisch an Ihre Partner und dann an die ganze Börse. Partner und die übliche Frist pflegen Sie unter „Unternehmen“.")}</p>
            </fieldset>
            <fieldset id="anbieter">
              <legend>{t("Wer soll anbieten?")}</legend>
              <div className="choice">
                <label><input type="radio" name="visibility" value="MARKET" defaultChecked={!targeted} />{t("Ganze Börse")}</label>
                <label><input type="radio" name="visibility" value="INVITED" defaultChecked={targeted} />{t("Nur ausgewählte Unternehmen")}</label>
              </div>
            </fieldset>
            <ProviderPicker providers={providers} selected={preselected} />
        </OrderFields>

        <div><SubmitButton className="accent">{t("Auftrag veröffentlichen")}</SubmitButton></div>
      </form>
    </AppShell>
  );
}
