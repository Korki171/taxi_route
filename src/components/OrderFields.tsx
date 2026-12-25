import type { TransferRequest } from "@prisma/client";
import { PlaceSelect, VehicleSelect } from "@/components/market";
import { RouteGuide } from "@/components/RouteGuide";
import { toLocalInput } from "@/lib/format";
import { HANDOFF_SHARE_OPTIONS } from "@/lib/handoff";
import { RIDE_KIND_LABEL } from "@/lib/labels";
import { getI18n } from "@/server/i18n";

const local = (x: Date | null | undefined) => (x ? toLocalInput(x) : undefined);

/** Felder eines Auftrags, gemeinsam für Einstellen und Bearbeiten. `children` steht am Ende der weiteren Angaben. */
export async function OrderFields({ values: d, contact, price, priceRequired, open, children }: {
  values: Partial<TransferRequest>;
  contact?: { name: string; phone: string | null };
  price?: string;
  priceRequired: boolean;
  open: boolean;
  children?: React.ReactNode;
}) {
  const { t } = await getI18n();
  const byPlane = !!(d.flightNumber || d.flightArrivalAt);
  return (
    <>
      <section className="card stack">
        <label>{t("Art der Fahrt")}
          <select name="kind" defaultValue={d.kind ?? "AIRPORT"}>
            {Object.entries(RIDE_KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
          </select>
          <span className="price-note">{t("Auch außerhalb der Wintersaison: Ausflüge, Firmenfahrten, Hochzeiten, Schul- und Vereinsfahrten.")}</span>
        </label>
        <div className="fields">
          <label>{t("Von")}<PlaceSelect name="pickupPlaceId" required defaultValue={d.pickupPlaceId} /></label>
          <label>{t("Nach")}<PlaceSelect name="dropoffPlaceId" required defaultValue={d.dropoffPlaceId} /></label>
          <label>{t("Abholung")}<input type="datetime-local" name="pickupAt" required defaultValue={local(d.pickupAt)} /></label>
          <label>{t("Personen")}<input type="number" name="passengers" min={1} max={60} required defaultValue={d.passengers ?? 2} /></label>
        </div>
        <fieldset>
          <legend>{t("Kommen die Fahrgäste mit dem Flieger?")}</legend>
          <div className="choice">
            <label><input type="radio" name="byPlane" value="no" defaultChecked={!byPlane} />{t("Nein")}</label>
            <label><input type="radio" name="byPlane" value="yes" defaultChecked={byPlane} />{t("Ja, mit dem Flieger")}</label>
          </div>
        </fieldset>
        <div className="fields flight-fields">
          <label>{t("Flugnummer")}<input name="flightNumber" maxLength={12} defaultValue={d.flightNumber ?? ""} placeholder={t("LH 2154")} /></label>
          <label>{t("Landung laut Flugplan")}<input type="datetime-local" name="flightArrivalAt" defaultValue={local(d.flightArrivalAt)} /></label>
        </div>
      </section>

      <section className="card stack">
        <label>{t(d.priceMode === "NEGOTIABLE" ? "Richtpreis in €" : "Festpreis in €")}<input name="price" inputMode="decimal" placeholder="180,00" required={priceRequired} defaultValue={price} /></label>
        <RouteGuide text={{ line: t("Etwa {km} km, {time} Fahrzeit. Üblich sind rund € {low} bis € {high}."), hint: t("Schätzung aus der Entfernung, ohne Maut und Wartezeit.") }} />
        <p className="price-note">{t("Das erste geprüfte Unternehmen kann den Auftrag direkt zu diesem Preis übernehmen. Die Abrechnung läuft direkt zwischen den Unternehmen.")}</p>
      </section>

      <details className="card more-actions" open={open}>
        <summary>{t("Weitere Angaben (optional)")}</summary>
        <div className="stack gap-top">
          <div className="fields">
            <label>{t("Abholadresse")}{" "}<small>{t("nur für Beteiligte")}</small><input name="pickupAddress" maxLength={200} defaultValue={d.pickupAddress ?? ""} placeholder={t("z. B. Terminal 2, Ankunft")} /></label>
            <label>{t("Zieladresse")}{" "}<small>{t("nur für Beteiligte")}</small><input name="dropoffAddress" maxLength={200} defaultValue={d.dropoffAddress ?? ""} /></label>
            <label>{t("Zeitfenster ± Minuten")}<input type="number" name="pickupWindowMinutes" min={0} max={240} defaultValue={d.pickupWindowMinutes ?? 0} /></label>
            <label>{t("Gepäckstücke")}<input type="number" name="luggage" min={0} max={80} defaultValue={d.luggage ?? 2} /></label>
            <label>{t("Skiausrüstung")}<input type="number" name="skiEquipment" min={0} max={60} defaultValue={d.skiEquipment ?? 0} /></label>
            <label>{t("Kindersitze")}<input type="number" name="childSeats" min={0} max={10} defaultValue={d.childSeats ?? 0} /></label>
            <label>{t("Fahrzeugkategorie")}<VehicleSelect name="vehicleCategory" defaultValue={d.vehicleCategory ?? undefined} emptyLabel={t("Beliebig, passend zur Gruppe")} /></label>
            <label>{t("Sondergepäck")}<input name="specialLuggage" maxLength={200} defaultValue={d.specialLuggage ?? ""} placeholder={t("Rollstuhl, Fahrrad, Golfbag")} /></label>
            <label>{t("Fahrgast Name")}<input name="passengerName" maxLength={120} defaultValue={contact?.name} /></label>
            <label>{t("Fahrgast Telefon")}<input name="passengerPhone" type="tel" maxLength={40} defaultValue={contact?.phone ?? ""} /></label>
            <label>{t("Angebote bis")}<input type="datetime-local" name="quoteDeadline" defaultValue={local(d.quoteDeadline)} /></label>
            <label>{t("Ihre Referenz")}{" "}<small>{t("nur für Sie sichtbar")}</small><input name="clientReference" maxLength={60} defaultValue={d.clientReference ?? ""} /></label>
            <label>{t("Ihr Anteil")}{" "}<small>{t("vom Fahrpreis")}</small>
              <select name="handoffSharePercent" defaultValue={String(d.handoffSharePercent ?? 0)}>
                {HANDOFF_SHARE_OPTIONS.map((p) => <option key={p} value={p}>{p === 0 ? t("Kein Anteil") : `${p} %`}</option>)}
              </select>
            </label>
          </div>
          <label>{t("Hinweise zur Abholung")}<textarea name="pickupNotes" rows={2} maxLength={500} defaultValue={d.pickupNotes ?? ""} placeholder={t("Namensschild, Treffpunkt")} /></label>
          <label>{t("Besondere Anforderungen")}<textarea name="requirements" rows={2} maxLength={500} defaultValue={d.requirements ?? ""} /></label>
          <label>{t("Buchungsbedingungen")}<textarea name="bookingTerms" rows={2} maxLength={1000} defaultValue={d.bookingTerms ?? ""} placeholder={t("Wartezeit am Flughafen inklusive bis 60 Minuten nach Landung")} /></label>
          <label>{t("Stornobedingungen")} <small>{t("optional")}</small>
            <textarea name="cancellationTerms" rows={3} maxLength={1000} defaultValue={d.cancellationTerms ?? ""} placeholder={t("z. B. Kostenlos bis 24 Stunden vor Abholung, danach 50 % des Fahrpreises. No-Show: voller Fahrpreis.")} />
            <span className="price-note">{t("Gelten mit der Annahme zwischen Ihnen und dem ausführenden Unternehmen. Transferborsa rechnet keine Gebühren aus und zieht kein Geld ein.")}</span>
          </label>
          <fieldset>
            <legend>{t("Preisart")}</legend>
            <div className="choice">
              <label><input type="radio" name="priceMode" value="FIXED" defaultChecked={d.priceMode !== "NEGOTIABLE"} />{t("Festpreis")}</label>
              <label><input type="radio" name="priceMode" value="NEGOTIABLE" defaultChecked={d.priceMode === "NEGOTIABLE"} />{t("Angebote einholen")}</label>
            </div>
            <p className="price-note">{t("Bei „Angebote einholen“ ist der Preis oben nur ein Richtpreis. Unternehmen nennen ihren Preis, Sie wählen aus.")}</p>
          </fieldset>
          {children}
        </div>
      </details>
    </>
  );
}
