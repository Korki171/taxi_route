import Link from "next/link";
import { Logo } from "../Logo";
import { LangSwitch } from "../LangSwitch";
import { getI18n } from "@/server/i18n";

/** Kopf der öffentlichen Seiten. Angemeldete kommen über „Zur App“ direkt zurück. */
export async function SiteHeader({ path, appHref, sections }: { path: string; appHref?: string; sections?: boolean }) {
  const { t } = await getI18n();
  return (
    <header className="hp-head">
      <nav aria-label={t("Abschnitte")}>
        {sections && <><a href="#ablauf">{t("Ablauf")}</a><Link href="/preise">{t("Preise")}</Link><a href="#fragen">{t("Fragen")}</a></>}
      </nav>
      <Link href="/" aria-label={t("Transferborsa, zur Startseite")}><Logo /></Link>
      <div>
        <LangSwitch path={path} className="hp-lang" />
        <Link href={appHref ?? "/login"}>{appHref ? t("Zur App") : t("Anmelden")}</Link>
      </div>
    </header>
  );
}
