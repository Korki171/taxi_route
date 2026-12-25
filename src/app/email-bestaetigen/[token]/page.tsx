import { AuthLayout } from "@/components/AuthLayout";
import { SubmitButton } from "@/components/SubmitButton";
import { Flash, type SP } from "@/components/ui";
import { getI18n } from "@/server/i18n";
import { confirmEmailAction } from "../../actions";

/** Bestätigt wird erst per Knopf: Virenscanner öffnen Links in E-Mails oft vorab. */
export default async function ConfirmEmailPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: SP }) {
  const { token } = await params;
  const { t } = await getI18n();
  return (
    <AuthLayout path={`/email-bestaetigen/${token}`}>
      <h1>{t("E-Mail-Adresse bestätigen")}</h1>
      <Flash searchParams={await searchParams} />
      <form action={confirmEmailAction.bind(null, token)}>
        <SubmitButton className="accent">{t("Bestätigen")}</SubmitButton>
      </form>
    </AuthLayout>
  );
}
