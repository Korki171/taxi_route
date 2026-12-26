import Link from "next/link";
import { actorCan, type OrgActor } from "@/server/authz/context";
import { getI18n } from "@/server/i18n";

/** Unterseiten eines Bereichs: die Hauptnavigation bleibt dadurch bei vier Punkten. */
export async function SectionTabs({ actor, area, current }: { actor: OrgActor; area: "fleet" | "org"; current: string }) {
  const { t } = await getI18n();
  const tabs = area === "fleet"
    ? [{ href: "/flotte", label: t("Fahrzeuge und Fahrten") }, { href: "/flotte/live", label: t("Live-Karte") }, ...(actorCan(actor, "fleet.manage") ? [{ href: "/flotte/tagesplan", label: t("Tagesplan") }] : [])]
    : [
        { href: "/organization", label: t("Firmendaten") },
        { href: "/organization/members", label: t("Team") },
        ...(actorCan(actor, "org.update") && actorCan(actor, "transfers.request") ? [{ href: "/organization/bestelllinks", label: t("Bestelllinks") }] : []),
        // Reine Auftraggeber brauchen keine Konzessionsnachweise
        ...(actorCan(actor, "documents.read") && (actorCan(actor, "jobs.accept") || !actorCan(actor, "transfers.request")) ? [{ href: "/organization/documents", label: t("Nachweise") }] : []),
      ];
  return (
    <nav className="tabs section-tabs" aria-label={t("Unterseiten")}>
      {tabs.map((x) => <Link key={x.href} href={x.href} aria-current={x.href === current ? "page" : undefined}>{x.label}</Link>)}
    </nav>
  );
}
