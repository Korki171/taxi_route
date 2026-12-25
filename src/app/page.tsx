import { Landing } from "@/components/landing/Landing";
import type { Metadata } from "next";
import { getI18n } from "@/server/i18n";
import { getActor } from "@/server/web";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `Transferborsa · ${t("Auftragsbörse für Taxi- und Transferunternehmen")}`, alternates: { canonical: "/" } };
}

/**
 * Die Website ist auch für angemeldete Nutzer erreichbar. Statt „Anmelden“ führt oben
 * ein Link zurück in die App, passend zur Rolle.
 */
export default async function Home() {
  const actor = await getActor();
  const appHref = !actor ? undefined
    : actor.org ? (actor.org.role === "DRIVER" ? "/fahrer" : "/dashboard")
    : actor.isPlatformAdmin ? "/admin" : "/no-organization";
  return <Landing appHref={appHref} />;
}
