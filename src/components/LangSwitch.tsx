import { LOCALES, type Locale } from "@/lib/i18n";
import { getI18n } from "@/server/i18n";

const NAME: Record<Locale, string> = { de: "Deutsch", en: "English", tr: "Türkçe", bs: "Bosanski" };

/** Sprachwahl. `path` ist die Seite, auf die nach dem Wechsel zurückgeleitet wird. */
export async function LangSwitch({ path = "/", className = "" }: { path?: string; className?: string }) {
  const { t, locale } = await getI18n();
  return (
    <details className={`lang ${className}`}>
      <summary aria-label={`${t("Sprache")}: ${NAME[locale]}`}>{NAME[locale]}</summary>
      <ul>
        {LOCALES.map((l) => (
          <li key={l}>
            <a href={`/lang/${l}?next=${encodeURIComponent(path)}`} hrefLang={l} lang={l} aria-current={l === locale || undefined}>{NAME[l]}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
