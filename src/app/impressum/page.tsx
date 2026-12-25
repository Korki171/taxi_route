import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Impressum · Transferborsa" };

export default function Impressum() {
  return (
    <LegalPage title="Impressum" path="/impressum">
      <p>Angaben gemäß § 5 E-Commerce-Gesetz und § 25 Mediengesetz.</p>
      <dl className="kv">
        <dt>Betreiber</dt><dd>[Vor- und Nachname]</dd>
        <dt>Anschrift</dt><dd>[Straße Nr., PLZ Ort, Österreich]</dd>
        <dt>E-Mail</dt><dd>transferborsatirol@gmail.com</dd>
        <dt>Gewerbe</dt><dd>Noch nicht angemeldet. Transferborsa ist im Aufbau.</dd>
      </dl>
      <h2>Blattlinie</h2>
      <p>Informationen über Transferborsa, eine Auftragsbörse für Personenbeförderung zwischen Unternehmen.</p>
      <h2>Streitbeilegung</h2>
      <p>
        Transferborsa richtet sich ausschließlich an Unternehmen. Zur Teilnahme an einem Streitbeilegungsverfahren vor einer
        Verbraucherschlichtungsstelle sind wir nicht verpflichtet und nicht bereit.
      </p>
    </LegalPage>
  );
}
