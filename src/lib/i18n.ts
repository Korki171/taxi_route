/**
 * Mehrsprachigkeit (Deutsch, Englisch, Türkisch und Bosnisch).
 *
 * Der deutsche Text ist der Schlüssel: `t("Anmelden")` liefert auf Deutsch den Text selbst
 * und sonst den Eintrag aus `EN`, `TR` oder `BS`. Fehlt eine Übersetzung, bleibt der deutsche
 * Text stehen (tests/i18n.test.ts prüft, dass alle Texte im Code übersetzt sind).
 * Platzhalter: `t("Einladung zu {name}", { name })`.
 */
import { BS } from "./i18n-bs";
import { EN } from "./i18n-en";
import { TR } from "./i18n-tr";

export type Locale = "de" | "en" | "tr" | "bs";
export const LOCALES: Locale[] = ["de", "en", "tr", "bs"];
export const LOCALE_COOKIE = "tr_lang";

const TEXTS: Record<Locale, Record<string, string>> = { de: {}, en: EN, tr: TR, bs: BS };

export type Vars = Record<string, string | number>;

export function translate(locale: Locale, key: string, vars?: Vars): string {
  const text = TEXTS[locale][key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (m: string, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

export type T = (key: string, vars?: Vars) => string;

export function makeT(locale: Locale): T {
  return (key, vars) => translate(locale, key, vars);
}

/** Wählt die Sprache aus Cookie oder Accept-Language (Deutsch für den Startmarkt, sonst Englisch). */
export function pickLocale(cookie: string | undefined, acceptLanguage: string | null): Locale {
  if (LOCALES.includes(cookie as Locale)) return cookie as Locale;
  const first = acceptLanguage?.split(",")[0]?.trim().toLowerCase() ?? "de";
  if (first.startsWith("de") || first === "*") return "de";
  if (first.startsWith("tr")) return "tr";
  // Kroatische und serbische Browser bekommen Bosnisch, das steht ihnen näher als Englisch.
  return /^(bs|hr|sr|sh)\b/.test(first) ? "bs" : "en";
}
