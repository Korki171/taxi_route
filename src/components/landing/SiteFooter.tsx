import Link from "next/link";
import { Logo } from "../Logo";

/** Nachweise der Fotos auf der Startseite (auch in docs/BILDNACHWEISE.md). */
const CREDITS = [
  { by: "Dekler Ph", page: "https://unsplash.com/photos/PH63jUkCU2M" },
  { by: "Christian Lue", page: "https://unsplash.com/photos/wPDCjEgsLJ0" },
  { by: "Lexi Anderson", page: "https://unsplash.com/photos/G8wPrJyNqWQ" },
  { by: "Daniel R.", page: "https://unsplash.com/photos/2RilRUwg2jQ" },
];

type T = (key: string, vars?: Record<string, string | number>) => string;

/** Fuß der öffentlichen Seiten: Marke, Links, Bildnachweise. */
export function SiteFooter({ t, loggedIn }: { t: T; loggedIn: boolean }) {
  const columns: { title: string; links: { label: string; href: string }[] }[] = [
    {
      title: t("Produkt"),
      links: [
        { label: t("Ablauf"), href: "/#ablauf" },
        { label: t("Partner"), href: "/#partner" },
        { label: t("Preise"), href: "/preise" },
        { label: t("Fragen"), href: "/#fragen" },
      ],
    },
    {
      title: t("Konto"),
      links: [
        ...(loggedIn ? [] : [{ label: t("Anmelden"), href: "/login" }]),
        { label: t("Unternehmen registrieren"), href: "/register?type=TRANSPORT_COMPANY" },
        { label: t("Reisebüro oder Hotel registrieren"), href: "/register?type=TRAVEL_AGENCY" },
      ],
    },
    {
      title: t("Rechtliches"),
      links: [
        { label: t("Impressum"), href: "/impressum" },
        { label: t("Datenschutz"), href: "/datenschutz" },
        { label: t("Nutzungsbedingungen"), href: "/nutzungsbedingungen" },
        { label: t("Kontakt"), href: "mailto:transferborsatirol@gmail.com?subject=Transferborsa" },
      ],
    },
  ];

  return (
    <footer className="hp-foot">
      {/* Besucherzahlen und Ladezeiten ohne Cookies: erst in Vercel einschalten, dann WEB_ANALYTICS=1 setzen (docs/BETRIEB.md) */}
      {process.env.WEB_ANALYTICS === "1" && <><script defer src="/_vercel/insights/script.js" /><script defer src="/_vercel/speed-insights/script.js" /></>}
      <div className="hp-foot-brand">
        <Link href="/" aria-label={t("Transferborsa, zur Startseite")}><Logo /></Link>
        <p>{t("Die Börse für Taxi- und Transferunternehmen in Tirol.")}</p>
      </div>
      <nav aria-label={t("Weitere Seiten")}>
        {columns.map((col) => (
          <div key={col.title}>
            <h3>{col.title}</h3>
            <ul>
              {col.links.map((l) => (
                <li key={l.href}>{l.href.startsWith("/") ? <Link href={l.href}>{l.label}</Link> : <a href={l.href}>{l.label}</a>}</li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="hp-foot-end">
        © 2026 Transferborsa · Innsbruck<br />
        {t("Fotos, bearbeitet, von Unsplash:")}{" "}
        {CREDITS.map((c, i) => <span key={c.page}>{i > 0 && ", "}<a href={c.page} target="_blank" rel="noopener">{c.by}</a></span>)}
      </p>
    </footer>
  );
}
