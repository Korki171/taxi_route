import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { AppShell } from "@/components/AppShell";
import { AutoRefresh } from "@/components/AutoRefresh";
import { SectionTabs } from "@/components/SectionTabs";
import type { SP } from "@/components/ui";
import { placeName } from "@/lib/places";
import { actorCan } from "@/server/authz/context";
import { getI18n } from "@/server/i18n";
import { dayPlan } from "@/server/services/dispatch";
import { referenceOf } from "@/server/services/marketplace";
import { requireOrgActor } from "@/server/web";

const css = (v: Record<string, number>) => v as CSSProperties;

/** Tagesplan je Fahrzeug. Wochenleiste und Stundenraster nach „Tasks & Events Timeline“ (21st.dev, Emirhan Albayrak), im eigenen Stil. */
export default async function DayPlanPage({ searchParams }: { searchParams: SP }) {
  const { t, f } = await getI18n();
  const { tag } = await searchParams;
  const actor = await requireOrgActor();
  if (!actorCan(actor, "fleet.manage")) redirect("/dashboard");
  const plan = await dayPlan(actor, typeof tag === "string" ? tag : undefined);
  const href = (day: string) => `/flotte/tagesplan?tag=${day}`;
  const hours = Array.from({ length: plan.toHour - plan.fromHour }, (_, i) => plan.fromHour + i);

  return (
    <AppShell actor={actor} path={href(plan.day)}>
      <SectionTabs actor={actor} area="fleet" current="/flotte/tagesplan" />
      <AutoRefresh />
      <div className="head-row">
        <div>
          <h1>{t("Tagesplan")}</h1>
          <p className="sub">{t("Welches Fahrzeug wann fährt. Fahrer und Fahrzeug ändern Sie in der Disposition.")}</p>
        </div>
        <Link href="/flotte/live#disposition" className="btn secondary">{t("Zur Disposition")}</Link>
      </div>

      <nav className="week" aria-label={t("Woche")}>
        <Link href={href(plan.previousWeek)} aria-label={t("Vorige Woche")}>‹</Link>
        {plan.week.map((d) => (
          <Link key={d.key} href={href(d.key)} aria-current={d.key === plan.day ? "date" : undefined} className={d.today ? "today" : undefined} data-rides={d.count || undefined}>
            <span>{f.day(d.date)}</span>
            <small>{t("Fahrten: {n}", { n: d.count })}</small>
          </Link>
        ))}
        <Link href={href(plan.nextWeek)} aria-label={t("Nächste Woche")}>›</Link>
      </nav>

      {plan.rides === 0 && <p className="empty">{t("Keine Fahrten an diesem Tag.")}</p>}
      {plan.rides > 0 && (
        <div className="day" style={css({ "--hours": hours.length })} tabIndex={0} role="region" aria-label={t("Tagesplan")}>
          <div className="day-hours" aria-hidden="true">
            {hours.map((h) => <span key={h}>{String(h % 24).padStart(2, "0")}:00</span>)}
          </div>
          {plan.columns.map((c) => (
            <section key={c.id ?? "open"} className={c.id ? "day-col" : "day-col open"} style={css({ "--lanes": c.lanes })}>
              <h2>{c.label ?? t("Noch ohne Fahrzeug")}</h2>
              {c.placed.length === 0 && <p className="day-free">{t("Frei")}</p>}
              <ol>
                {c.placed.map((b) => (
                  <li key={b.id} style={css({ "--from": b.from / 60 - plan.fromHour, "--len": (b.to - b.from) / 60, "--lane": b.lane })}>
                    <Link href={`/boerse/auftrag/${b.request.id}`} className={b.conflicts.length ? "ride conflict" : b.status === "COMPLETED" ? "ride done" : "ride"}>
                      <strong>{f.time(b.request.pickupAt)} {t(placeName(b.request.pickupPlaceId))} → {t(placeName(b.request.dropoffPlaceId))}</strong>
                      <span>{b.driver?.name ?? t("kein Fahrer")} · {t("{n} Pers.", { n: b.request.passengers })}</span>
                      {b.conflicts.length > 0 && <span className="plan-conflict">{t("Überschneidung mit {refs}", { refs: b.conflicts.map(referenceOf).join(", ") })}</span>}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </AppShell>
  );
}
