import Link from "next/link";
import "./landing.css";
import { HeroFilm } from "./HeroFilm";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { appUrl } from "@/server/email";
import { getI18n } from "@/server/i18n";
import { PLANS } from "@/lib/plans";

// Startseite (Dezember 2026): Nachtfahrt als Film, daneben wechselt eine Beispielfahrt den Betrieb. Wenig Text, große Bilder.
// Die App-Bilder sind echte Aufnahmen mit den erfundenen Demo-Fahrten (prisma/seed.ts), als Beispiel gekennzeichnet.

const FAQ: [string, string][] = [
  ["Wer prüft die Unternehmen?", "Wir prüfen Konzession, Versicherung und Firmendaten, bevor ein Unternehmen Aufträge übernehmen oder Fahrzeuge anbieten darf. Geprüft wird je Geschäftsfunktion. Grenzüberschreitende Strecken werden gesondert betrachtet."],
  ["Wer sieht die Daten meiner Fahrgäste?", "Nur der Auftraggeber und das Unternehmen, das die bestätigte Fahrt durchführt. Andere Teilnehmer der Börse sehen Strecke, Zeit, Personenzahl und Gepäck, aber keine Namen oder Telefonnummern."],
  ["Wie wird bezahlt?", "Fahrpreise rechnen die beteiligten Unternehmen direkt miteinander ab; vereinbarter Preis und Rechnungsreferenz werden mit der Buchung gespeichert. Taxiunternehmen zahlen für Transferborsa einen festen Monatspreis per Rechnung. Für Reisebüros und Hotels ist die Nutzung kostenlos."],
  ["Was gilt bei Storno oder Verspätung?", "Die vereinbarten Stornobedingungen werden mit jeder Buchung festgehalten. Änderungen, Verspätungen und Rückfragen laufen über den Auftrag selbst, damit beide Seiten denselben Stand sehen."],
];

/** Erfundene Beispielfahrten: von, nach, Uhrzeit, Personen, Preis, wer abgibt, wer übernimmt. */
const RIDES: [string, string, string, number, string, string, string][] = [
  ["München", "Sölden", "14:30", 6, "390 €", "Innsbruck", "Sölden"],
  ["Innsbruck", "Ischgl", "09:15", 7, "210 €", "Landeck", "Ischgl"],
  ["Kitzbühel", "Salzburg", "05:40", 4, "180 €", "St. Johann", "Kitzbühel"],
  ["Mayrhofen", "Innsbruck", "11:00", 5, "160 €", "Schwaz", "Mayrhofen"],
];

const TRUST: [string, string][] = [
  ["Papiere geprüft", "Konzession und Versicherung sehen wir uns an, bevor jemand eine Fahrt übernehmen darf."],
  ["Bewertet nach der Fahrt", "Beide Seiten bewerten einander. Sichtbar wird es erst, wenn beide fertig sind."],
  ["Gesperrt heißt gesperrt", "Mit wem Sie nicht arbeiten wollen, der sieht Ihre Fahrten nicht."],
  ["Alles schriftlich", "Preis, Gepäck und Storno stehen in einer Bestätigung, für beide Seiten dieselbe."],
];

const USES: [string, string][] = [
  ["Rückfahrten füllen", "Sie bieten freie Plätze und leere Rückwege an, damit der Wagen nicht umsonst heimfährt."],
  ["Kollegen direkt anfragen", "Sie schicken einen Auftrag gezielt an einen Betrieb, mit dem Sie gern arbeiten."],
  ["Für Hotels und Reisebüros fahren", "Auch sie stellen hier Transfers für ihre Gäste ein. Für sie ist das kostenlos."],
  ["Fahrer und Wagen im Blick", "Die Live-Karte zeigt, wo Ihre Fahrer sind und welchen Auftrag sie gerade haben."],
  ["Am Monatsende abrechnen", "Alle gefahrenen Fahrten stehen je Partner in einer Liste, mit Preis und Anteil. Die Liste laden Sie für Excel herunter."],
];

export async function Landing({ appHref }: { appHref?: string } = {}) {
  const { t, f } = await getI18n();
  const registerHref = appHref ?? "/register?type=TRANSPORT_COMPANY";
  const register = appHref ? t("Zur App") : t("Unternehmen registrieren");
  // Für Suchmaschinen und Antwortdienste: wer wir sind und die häufigen Fragen, wortgleich mit der Seite
  const facts = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: "Transferborsa", url: appUrl("/"), logo: appUrl("/icon-512.png"), areaServed: "Tirol", description: t("Die Börse für Taxi- und Transferunternehmen in Tirol.") },
      { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: t(q), acceptedAnswer: { "@type": "Answer", text: t(a) } })) },
    ],
  };
  return (
    <div className="hp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(facts).replace(/</g, "\\u003c") }} />
      <SiteHeader path="/" appHref={appHref} sections />
      <main>
        <HeroFilm
          rides={RIDES.map(([a, b, time, n, price, from, to]) => ({
            route: `${t(a)} → ${t(b)}`,
            facts: [t("{time} Uhr", { time }), t("{n} Personen", { n }), price].join(", "),
            from: t("Betrieb in {ort} gibt ab", { ort: from }),
            to: t("Betrieb in {ort} übernimmt", { ort: to }),
          }))}
          text={{ example: t("Beispielfahrt"), open: t("Wer übernimmt?"), pause: t("Film anhalten"), play: t("Film abspielen") }}
        >
          <div className="hp-hero-end">
            <h1 id="hp-title"><span>{t("Fahrten abgeben.")}</span> <span>{t("Fahrten übernehmen.")}</span></h1>
            <div>
              <p>{t("Die Auftragsbörse für Taxi- und Transferunternehmen in Tirol. Ausgebucht? Ein geprüfter Betrieb fährt für Sie. Wagen frei? Sie übernehmen Aufträge von anderen.")}</p>
              <Link href={registerHref} className="hp-btn">{register}</Link>
            </div>
          </div>
        </HeroFilm>

        <p className="hp-line hp-in"><span>{t("Ihr Van steht in Ischgl,")}</span> <span>{t("der Gast landet in München.")}</span> <span>{t("Ein Kollege vor Ort fährt.")}</span></p>

        <div id="ablauf">
          <section className="hp-pair" aria-labelledby="hp-einstellen">
            <div className="hp-in">
              <h2 id="hp-einstellen">{t("Auftrag abgeben")}</h2>
              <p>{t("Sie stellen die Fahrt mit Strecke, Uhrzeit, Personen und Gepäck ein. Entweder zu Ihrem Festpreis, oder Sie lassen sich Angebote machen.")}</p>
            </div>
            <img src="/landing/nacht/cockpit.webp" width={1600} height={2400} alt={t("Cockpit mit großem Bildschirm und Navigationskarte")} loading="lazy" />
          </section>
          <section className="hp-pair hp-pair-flip" aria-labelledby="hp-uebernehmen">
            <div className="hp-in">
              <h2 id="hp-uebernehmen">{t("Auftrag übernehmen")}</h2>
              <p>{t("Sie sehen offene Fahrten in Liste und Karte und nehmen, was zu Ihrem Wagen passt. Name und Telefonnummer des Gastes bekommen Sie nach der Bestätigung.")}</p>
            </div>
            <img src="/landing/nacht/taxi-regen.webp" width={1300} height={1950} alt={t("Taxi mit leuchtendem Dachschild auf nasser Straße bei Nacht")} loading="lazy" />
          </section>
        </div>

        <section className="hp-app" aria-labelledby="hp-app">
          <h2 id="hp-app" className="hp-in">{t("So sehen Aufträge in der Börse aus")}</h2>
          <div className="hp-in">
            <img className="hp-app-wide" src="/landing/app/boerse.webp" width={2400} height={1500} alt={t("Die Börse am Rechner: links offene Fahrten mit Uhrzeit, Strecke und Preis, rechts dieselben Fahrten auf der Karte")} loading="lazy" />
            <img className="hp-app-phone" src="/landing/app/auftrag.webp" width={1170} height={2532} alt={t("Ein Auftrag am Handy: Flughafen München nach Sölden mit Karte, Festpreis und dem Knopf Übernehmen")} loading="lazy" />
          </div>
          <p className="hp-note">{t("Aufnahmen aus der App mit Beispielfahrten. Echte Aufträge sehen Sie nach der Anmeldung.")} <span>{t("Karte:")} © OpenStreetMap, OpenMapTiles, OpenFreeMap</span></p>
        </section>

        <section className="hp-faq hp-uses" aria-labelledby="hp-funktionen">
          <h2 id="hp-funktionen">{t("Was Sie noch damit machen")}</h2>
          <dl>{USES.map(([k, v]) => <div key={k} className="hp-in"><dt>{t(k)}</dt><dd>{t(v)}</dd></div>)}</dl>
        </section>

        <section id="partner" className="hp-trust" aria-labelledby="hp-wen">
          <h2 id="hp-wen" className="hp-in">{t("Nur geprüfte Betriebe fahren.")}</h2>
          <dl>{TRUST.map(([k, v]) => <div key={k} className="hp-in"><dt>{t(k)}</dt><dd>{t(v)}</dd></div>)}</dl>
        </section>

        <section className="hp-price" aria-labelledby="hp-preis">
          <h2 id="hp-preis" className="hp-in">{t("Was es kostet")}</h2>
          <ul>
            {PLANS.map((p) => <li key={p.id} className="hp-in"><strong>{f.money(p.priceCents)}</strong><span>{t(p.features[0])}</span></li>)}
          </ul>
          <div className="hp-price-end">
            <p>{t("Fester Monatspreis für Taxi- und Transferunternehmen, netto und per Rechnung, egal wie viele Fahrten. Hotels und Reisebüros zahlen nichts.")}</p>
            <Link href="/preise" className="hp-link">{t("Alle Leistungen ansehen")}</Link>
          </div>
        </section>

        <section id="fragen" className="hp-faq" aria-labelledby="hp-fragen">
          <h2 id="hp-fragen">{t("Häufige Fragen")}</h2>
          <div>{FAQ.map(([q, a]) => <details key={q}><summary>{t(q)}</summary><p>{t(a)}</p></details>)}</div>
        </section>

        <section className="hp-end" aria-labelledby="hp-schluss">
          <div className="hp-in">
            <h2 id="hp-schluss">{t("Melden Sie Ihren Betrieb an.")}</h2>
            <p>{t("Wir prüfen Ihre Unterlagen und schalten Sie danach für die Börse frei.")}</p>
            <Link href={registerHref} className="hp-btn">{register}</Link>
          </div>
        </section>
      </main>
      <SiteFooter t={t} loggedIn={!!appHref} />
    </div>
  );
}
