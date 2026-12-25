import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getI18n } from "@/server/i18n";
import { LangSwitch } from "./LangSwitch";
import "./auth.css";

/** Rahmen für Anmeldung, Registrierung, Passwort und Einladung: links ein Taxi bei Nacht, rechts das Formular. */
export async function AuthLayout({ path, wide, children }: { path: string; wide?: boolean; children: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <div className="auth">
      <aside className="auth-side">
        <Link href="/" className="wordmark" aria-label="Transferborsa"><Logo /></Link>
        <div className="auth-pitch">
          <p className="auth-claim">{t("Fahrten abgeben.")}<br />{t("Fahrten übernehmen.")}</p>
          <p className="auth-lead">{t("Die Auftragsbörse für geprüfte Taxi- und Transferunternehmen in Tirol.")}</p>
        </div>
        <nav className="auth-foot" aria-label={t("Rechtliches")}>
          <Link href="/impressum">{t("Impressum")}</Link>
          <Link href="/datenschutz">{t("Datenschutz")}</Link>
          <Link href="/nutzungsbedingungen">{t("Nutzungsbedingungen")}</Link>
        </nav>
      </aside>
      <main id="main" className="auth-main">
        <div className="auth-top"><LangSwitch path={path} /></div>
        <div className={wide ? "auth-body wide" : "auth-body"}>
          <p className="back"><Link href="/">{t("← Zur Startseite")}</Link></p>
          {children}
        </div>
      </main>
    </div>
  );
}
