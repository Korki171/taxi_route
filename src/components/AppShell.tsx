import { SubmitButton } from "@/components/SubmitButton";
import { Logo } from "@/components/Logo";
import Link from "next/link";
import { Suspense } from "react";
import { NavProgress } from "./NavProgress";
import { db } from "@/lib/db";
import { ORG_TYPE_LABEL, ROLE_LABEL } from "@/lib/labels";
import type { Actor } from "@/server/authz/context";
import { actorCan } from "@/server/authz/context";
import { logoutAction, resendVerificationAction, setTwoFactorAction, switchOrgAction } from "@/app/actions";
import { getI18n } from "@/server/i18n";
import { listNotifications } from "@/server/services/inbox";
import { Bell } from "./Bell";
import { LangSwitch } from "./LangSwitch";
import { ShellNav, type NavItem } from "./ShellNav";

export async function AppShell({ actor, children, narrow, path }: { actor: Actor; children: React.ReactNode; narrow?: boolean; path?: string }) {
  const { t, f } = await getI18n();
  const memberships = await db.membership.findMany({
    where: { userId: actor.userId },
    select: { organization: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const me = await db.user.findUnique({ where: { id: actor.userId }, select: { twoFactorEmail: true } });
  const isDriver = actor.org?.role === "DRIVER";
  const news = actor.org && !isDriver ? await listNotifications(actor, t, f.dateTime) : null;
  const items: NavItem[] = [];
  // Reisebüros: nur Übersicht, Aufträge und Konto, keine Börse und keine Flottenfunktionen.
  const isAgencyOnly = actorCan(actor, "transfers.request") && !actorCan(actor, "jobs.accept");
  if (actor.org && !isDriver) items.push({ href: "/dashboard", label: t("Übersicht"), icon: "home" });
  if (isAgencyOnly) items.push({ href: "/boerse?view=meine", label: t("Meine Aufträge"), icon: "orders" });
  else if (actorCan(actor, "jobs.accept") || actorCan(actor, "transfers.request")) items.push({ href: "/boerse", label: t("Börse"), icon: "orders" });
  if (actor.org && !isDriver) items.push({ href: "/nachrichten", label: t("Nachrichten"), icon: "chat", count: news?.unreadMessages });
  if (actorCan(actor, "fleet.manage")) items.push({ href: "/flotte", label: t("Flotte"), icon: "car" });
  if (isDriver) items.push({ href: "/fahrer", label: t("Meine Fahrten"), icon: "car" });
  if (actor.org && !isDriver) items.push({ href: "/organization", label: t("Unternehmen"), icon: "org" });
  if (actor.isPlatformAdmin) items.push({ href: "/admin", label: t("Administration"), icon: "admin" });

  return (
    <>
      <Suspense><NavProgress label={t("Seite wird geladen")} /></Suspense>
      <a href="#main" className="skip">{t("Zum Inhalt springen")}</a>
      <header className="shell">
        <div className="shell-bar">
          <Link href={isDriver ? "/fahrer" : "/dashboard"} className="wordmark" aria-label="Transferborsa"><Logo /></Link>
          <ShellNav
            items={items}
            name={actor.name}
            bell={news && (
              <Bell
                items={news.items}
                labels={{ title: t("Mitteilungen"), open: t("Mitteilungen, ungelesen: {n}", { n: news.unread }), all: t("Alle"), unread: t("Ungelesen"), none: t("Noch keine Mitteilungen."), noneUnread: t("Alles gelesen."), gone: t("Nicht mehr offen"), markAll: t("Alle als gelesen markieren") }}
              />
            )}
            scope={actor.org ? `${actor.org.name} · ${t(ROLE_LABEL[actor.org.role])}` : undefined}
            labels={{ nav: t("Hauptnavigation"), menu: t("Menü"), more: t("Mehr"), close: t("Schließen"), account: t("Konto und Organisation") }}
          >
            <div className="acct">
              {actor.org && (
                <p className="acct-org">
                  <strong>{actor.org.name}</strong>
                  <span>{t(ORG_TYPE_LABEL[actor.org.type])} · {t(ROLE_LABEL[actor.org.role])}</span>
                </p>
              )}
              {memberships.length > 1 && actor.org && (
                <form action={switchOrgAction} className="inline">
                  <select name="orgId" defaultValue={actor.org.id} aria-label={t("Organisation wechseln")}>
                    {memberships.map((m) => (
                      <option key={m.organization.id} value={m.organization.id}>{m.organization.name}</option>
                    ))}
                  </select>
                  <SubmitButton className="secondary">{t("Wechseln")}</SubmitButton>
                </form>
              )}
              <form action={setTwoFactorAction} className="acct-2fa">
                <input type="hidden" name="back" value={path ?? (isDriver ? "/fahrer" : "/dashboard")} />
                <input type="hidden" name="on" value={me?.twoFactorEmail ? "0" : "1"} />
                <span>{me?.twoFactorEmail ? t("Anmeldung mit E-Mail-Code: an") : t("Anmeldung mit E-Mail-Code: aus")}</span>
                <SubmitButton className="link">{me?.twoFactorEmail ? t("Ausschalten") : t("Einschalten")}</SubmitButton>
              </form>
              <Link href="/konto">{t("Mein Konto")}</Link>
              <div className="acct-row">
                <LangSwitch path={path ?? "/dashboard"} />
                <form action={logoutAction}>
                  <SubmitButton className="secondary">{t("Abmelden")}</SubmitButton>
                </form>
              </div>
            </div>
          </ShellNav>
        </div>
      </header>
      <main id="main" className={narrow ? "app narrow" : "app"}>
        {!actor.emailVerified && (
          <form action={resendVerificationAction} className="flash verify">
            <span>{t("Bitte bestätigen Sie Ihre E-Mail-Adresse. Der Link liegt in Ihrem Postfach.")}</span>
            <SubmitButton className="link">{t("Link erneut senden")}</SubmitButton>
          </form>
        )}
        {children}
        <nav className="footer-links app-foot" aria-label={t("Website und Rechtliches")}>
          <Link href="/">{t("Zur Website")}</Link>
          <Link href="/impressum">{t("Impressum")}</Link>
          <Link href="/datenschutz">{t("Datenschutz")}</Link>
          <Link href="/nutzungsbedingungen">{t("Nutzungsbedingungen")}</Link>
        </nav>
      </main>
    </>
  );
}
