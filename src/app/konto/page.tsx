import { AppShell } from "@/components/AppShell";
import { SubmitButton } from "@/components/SubmitButton";
import { Flash, type SP } from "@/components/ui";
import { getI18n } from "@/server/i18n";
import { requireActor } from "@/server/web";
import { deleteAccountAction } from "../actions";

export default async function AccountPage({ searchParams }: { searchParams: SP }) {
  const { t } = await getI18n();
  const actor = await requireActor();
  return (
    <AppShell actor={actor} narrow path="/konto">
      <h1>{t("Mein Konto")}</h1>
      <p className="sub">{actor.name} · {actor.email}</p>
      <Flash searchParams={await searchParams} />
      <section className="card stack">
        <h2>{t("Konto löschen")}</h2>
        <p>{t("Name, E-Mail, Standortverlauf und Anmeldungen werden sofort gelöscht. Das lässt sich nicht rückgängig machen.")}</p>
        <p>{t("Sind Sie allein in Ihrem Unternehmen, wird es geschlossen: Nachweise, Fahrgastdaten und Kontaktdaten werden gelöscht. Firmenname und Buchungen bleiben für die Abrechnung Ihrer Geschäftspartner erhalten.")}</p>
        <form action={deleteAccountAction} className="stack">
          <label>{t("Passwort")}<input name="password" type="password" required autoComplete="current-password" /></label>
          <label className="check"><input type="checkbox" required />{t("Ja, mein Konto endgültig löschen")}</label>
          <div><SubmitButton className="danger">{t("Konto löschen")}</SubmitButton></div>
        </form>
      </section>
    </AppShell>
  );
}
