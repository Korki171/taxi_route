import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { OrderFields } from "@/components/OrderFields";
import { Flash, type SP } from "@/components/ui";
import { actorCan } from "@/server/authz/context";
import { AppError } from "@/server/errors";
import { getI18n } from "@/server/i18n";
import { getTransferRequest, referenceOf } from "@/server/services/marketplace";
import { requireOrgActor } from "@/server/web";
import { updateTransferRequestAction } from "../../../../actions";

export default async function EditRequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { t } = await getI18n();
  const { id } = await params;
  const sp = await searchParams;
  const actor = await requireOrgActor();
  const { role, request: r, contacts, quotes } = await getTransferRequest(actor, id).catch((e) => {
    if (e instanceof AppError && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  if (role !== "requester" || !actorCan(actor, "transfers.request")) notFound();
  if (r.status !== "OPEN") redirect(`/boerse/auftrag/${id}?error=${encodeURIComponent("Auftrag nicht gefunden oder bereits vergeben.")}`);
  const openQuotes = quotes.filter((q) => q.status === "SUBMITTED").length;

  return (
    <AppShell actor={actor}>
      <p className="back"><Link href={`/boerse/auftrag/${id}`}>{t("← Zum Auftrag")}</Link></p>
      <h1>{t("Auftrag {ref} bearbeiten", { ref: referenceOf(r.number) })}</h1>
      <p className="sub">{t("Ändern können Sie den Auftrag, solange ihn niemand übernommen hat.")}</p>
      <Flash searchParams={sp} />
      {openQuotes > 0 && (
        <p className="flash warn">
          {t(openQuotes === 1 ? "Es liegt 1 Angebot vor." : "Es liegen {n} Angebote vor.", { n: openQuotes })}{" "}
          {t("Ändern Sie Strecke, Zeit, Leistung, Preis oder Bedingungen, verfallen die Angebote und die Anbieter werden informiert.")}
        </p>
      )}
      <form action={updateTransferRequestAction} className="stack order-form">
        <input type="hidden" name="requestId" value={r.id} />
        <input type="hidden" name="revision" value={r.revision} />
        <OrderFields
          values={r}
          contact={contacts[0]}
          price={r.priceCents ? (r.priceCents / 100).toFixed(2).replace(".", ",") : ""}
          priceRequired={r.priceMode === "FIXED"}
          open
        />
        <div className="inline">
          <SubmitButton className="accent">{t("Änderungen speichern")}</SubmitButton>
          <Link href={`/boerse/auftrag/${id}`} className="btn secondary">{t("Abbrechen")}</Link>
        </div>
      </form>
    </AppShell>
  );
}
