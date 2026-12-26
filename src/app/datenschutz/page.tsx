import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Datenschutz · Transferborsa" };

export default function Datenschutz() {
  return (
    <LegalPage title="Datenschutzerklärung" path="/datenschutz">
      <h2>1. Verantwortlicher</h2>
      <p>[Firmenname, Anschrift, E-Mail]. Kontakt in Datenschutzfragen: transferborsatirol@gmail.com.</p>

      <h2>2. Welche Daten wir verarbeiten und wofür</h2>
      <ul>
        <li>
          <strong>Konto und Unternehmen:</strong> Name, E-Mail, Passwort (nur als Hash gespeichert), Rolle im Unternehmen,
          Firmendaten. Zweck: Bereitstellung der Plattform (Art. 6 Abs. 1 lit. b DSGVO).
        </li>
        <li>
          <strong>Prüfunterlagen:</strong> Konzession, Versicherungsnachweis und ähnliche Dokumente. Zweck: Prüfung, ob ein
          Unternehmen Beförderungen anbieten darf (Art. 6 Abs. 1 lit. b und f DSGVO).
        </li>
        <li>
          <strong>Aufträge und Buchungen:</strong> Strecke, Zeit, Personenzahl, Gepäck, Preise, Verlauf. Namen und Telefonnummern
          von Fahrgästen sehen nur der Auftraggeber und das ausführende Unternehmen. Zweck: Vermittlung und Durchführung der
          Fahrten (Art. 6 Abs. 1 lit. b DSGVO).
        </li>
        <li>
          <strong>Bestelllinks:</strong> Unternehmen können einen festen Link für Bestellungen ohne Anmeldung anlegen, zum
          Beispiel für eine Rezeption. Wir verarbeiten dabei die Angaben aus dem Formular, die beim Link hinterlegte
          E-Mail-Adresse für Bestätigungen und die IP-Adresse (höchstens 24 Stunden, zum Schutz vor Missbrauch). Zweck:
          Vermittlung der bestellten Fahrt (Art. 6 Abs. 1 lit. b und f DSGVO).
        </li>
        <li>
          <strong>Sicherheit:</strong> Protokoll wichtiger Aktionen, Anmeldeversuche je E-Mail und IP-Adresse (höchstens 24
          Stunden). Zweck: Schutz vor Missbrauch (Art. 6 Abs. 1 lit. f DSGVO).
        </li>
        <li>
          <strong>Standort von Fahrern:</strong> Nur während einer vom Fahrer gestarteten Schicht und nach seiner Zustimmung
          überträgt das Handy etwa alle 15 Sekunden die Position (Koordinaten, Genauigkeit, Geschwindigkeit, Richtung). Sie
          ist nur für die Disposition des eigenen Unternehmens sichtbar, die letzte Position wird bei Schichtende entfernt und
          der Verlauf nach 30 Tagen gelöscht. Zweck: Koordination und Nachweis der Fahrten (Art. 6 Abs. 1 lit. a, b und f
          DSGVO). Die Zustimmung kann jederzeit widerrufen werden; ohne Schicht wird nichts übertragen.
        </li>
      </ul>

      <h2>3. Cookies</h2>
      <p>
        Wir verwenden nur technisch notwendige Cookies: ein Sitzungs-Cookie für die Anmeldung und ein Cookie für die gewählte
        Sprache. Es gibt keine Werbe- oder Analyse-Cookies. Schriften werden von unserem eigenen Server geladen.
      </p>

      <h2>4. Empfänger und Auftragsverarbeiter</h2>
      <ul>
        <li>Hosting: Vercel Inc. [Region, Vertrag zur Auftragsverarbeitung]</li>
        <li>Datenbank: Supabase [Region und Vertrag zur Auftragsverarbeitung eintragen]</li>
        <li>E-Mail-Versand: Resend [Region, Vertrag zur Auftragsverarbeitung]</li>
        <li>
          Kartendarstellung auf der Live-Karte: Straßenkarte von OpenFreeMap (openfreemap.org), Satellitenbild, Relief und Beschriftung von Esri
          (arcgisonline.com) und für Österreich das Luftbild von basemap.at (mapsneu.wien.gv.at). Beim Anzeigen der Karte lädt Ihr
          Browser Kartenkacheln direkt von diesen Servern; dabei werden
          Ihre IP-Adresse und die Adresse unserer Website übermittelt, nicht aber Fahrzeug- oder Fahrerpositionen.
        </li>
      </ul>
      <p>
        Soweit Daten in die USA übermittelt werden, stützen wir uns auf das EU-US Data Privacy Framework oder
        Standardvertragsklauseln. [Vor Livebetrieb je Anbieter prüfen.]
      </p>

      <h2>5. Speicherdauer</h2>
      <p>
        Unter „Mein Konto“ können Sie Ihr Konto jederzeit selbst löschen. Wir speichern Daten, solange das Konto besteht, und danach nur, soweit gesetzliche Aufbewahrungspflichten bestehen
        (z. B. sieben Jahre für buchhaltungsrelevante Unterlagen). [Fristen für Prüfunterlagen und Buchungen festlegen.]
      </p>

      <h2>6. Ihre Rechte</h2>
      <p>
        Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch. Wenden
        Sie sich dazu an transferborsatirol@gmail.com. Sie können sich außerdem bei der österreichischen Datenschutzbehörde
        (www.dsb.gv.at) beschweren.
      </p>
    </LegalPage>
  );
}
