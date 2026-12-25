import { SubmitButton } from "@/components/SubmitButton";
import type { DocumentType } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SectionTabs } from "@/components/SectionTabs";
import { AppShell } from "@/components/AppShell";
import { Badge, Flash, type SP } from "@/components/ui";
import { DOC_STATUS_LABEL } from "@/lib/labels";
import { actorCan } from "@/server/authz/context";
import { listOwnDocuments } from "@/server/services/documents";
import { DOCUMENT_LABELS, EXPIRY_WARN_DAYS } from "@/server/services/verification-rules";
import { requireOrgActor } from "@/server/web";
import { deleteDocumentAction, uploadDocumentAction } from "../../actions";
import { getI18n } from "@/server/i18n";

/** Pflicht sind Konzession und Versicherung (siehe missingTransportDocuments), der Rest hilft bei der Prüfung. */
const CHECKLIST = [
  { types: ["TAXI_CONCESSION", "RENTAL_CAR_LICENSE"], label: "Taxi- oder Mietwagenkonzession", required: true },
  { types: ["INSURANCE"], label: "Versicherungsnachweis", required: true },
  { types: ["BUSINESS_LICENSE"], label: "Gewerbeberechtigung", required: false },
  { types: ["COMMERCIAL_REGISTER"], label: "Firmenbuch-/Handelsregisterauszug", required: false },
] as const;
const CHECK_TEXT = { ok: "Geprüft", soon: "Läuft bald ab", pending: "In Prüfung", expired: "Abgelaufen", rejected: "Abgelehnt", missing: "Fehlt" } as const;
const CHECK_BADGE = { ok: "VERIFIED", soon: "PENDING", pending: "PENDING", expired: "REJECTED", rejected: "REJECTED", missing: "NONE" } as const;

export default async function DocumentsPage({ searchParams }: { searchParams: SP }) {
  const { t, f } = await getI18n();
  const sp = await searchParams;
  const actor = await requireOrgActor();
  if (!actorCan(actor, "documents.read")) redirect("/dashboard");
  const docs = await listOwnDocuments(actor);
  const manage = actorCan(actor, "documents.manage");
  const now = new Date();
  const soon = new Date(now.getTime() + EXPIRY_WARN_DAYS * 86_400_000);
  /** Stand je Nachweis: das beste vorhandene Dokument zählt. */
  const checklist = CHECKLIST.map((c) => {
    const own = docs.filter((d) => (c.types as readonly DocumentType[]).includes(d.type));
    const valid = own.filter((d) => !d.validUntil || d.validUntil > now);
    const ok = valid.filter((d) => d.status === "APPROVED").sort((a, b) => (b.validUntil?.getTime() ?? Infinity) - (a.validUntil?.getTime() ?? Infinity))[0];
    const state = ok
      ? ok.validUntil && ok.validUntil <= soon ? "soon" : "ok"
      : valid.some((d) => d.status === "PENDING") ? "pending"
      : own.some((d) => d.validUntil && d.validUntil <= now) ? "expired"
      : own.some((d) => d.status === "REJECTED") ? "rejected" : "missing";
    return { ...c, state, until: ok?.validUntil ?? null } as const;
  });

  return (
    <AppShell actor={actor}>
      <SectionTabs actor={actor} area="org" current="/organization/documents" />
      <h1>{t("Nachweise")}</h1>
      <p className="sub">
        {t("Gewerbe-, Konzessions- und Versicherungsnachweise. Nur Ihre Organisation und die Transferborsa-Prüfer haben Zugriff.")}
      </p>
      <Flash searchParams={sp} />

      <ul className="checklist" aria-label={t("Welche Nachweise vorliegen")}>
        {checklist.map((c) => (
          <li key={c.label} className={`check-${c.state === "missing" && !c.required ? "optional" : c.state}`}>
            <span className="check-need">{t(c.required ? "Pflicht" : "Freiwillig")}</span>
            <strong>{t(c.label)}</strong>
            <span className="check-state">
              <Badge status={CHECK_BADGE[c.state]}>{t(CHECK_TEXT[c.state])}</Badge>
              {c.until && <span className="price-note">{t("gültig bis {date}", { date: f.date(c.until) })}</span>}
            </span>
            {manage && c.state !== "ok" && c.state !== "pending" && <Link href={`/organization/documents?type=${c.types[0]}#hochladen`}>{t("Hochladen")}</Link>}
          </li>
        ))}
      </ul>

      <section className="card">
        <h2>{t("Hinterlegte Dokumente")}</h2>
        {docs.length === 0 ? (
          <p className="muted">{t("Noch keine Dokumente hochgeladen.")}</p>
        ) : (
          <div className="table-wrap">
            <table className="responsive">
              <thead><tr><th>{t("Art")}</th><th>{t("Bezeichnung")}</th><th>{t("Gültig bis")}</th><th>{t("Status")}</th><th>{t("Hinweis")}</th><th></th></tr></thead>
              <tbody>
                {docs.map((d) => {
                  const expired = d.validUntil && d.validUntil <= now;
                  return (
                    <tr key={d.id}>
                      <td>{t(DOCUMENT_LABELS[d.type])}</td>
                      <td><a href={`/api/documents/${d.id}`}>{d.title}</a> <span className="muted">({Math.ceil(d.sizeBytes / 1024)} KB)</span></td>
                      <td>{d.validUntil ? f.date(d.validUntil) : "–"} {expired && <Badge status="REJECTED">{t("Abgelaufen")}</Badge>}{!expired && d.validUntil && d.validUntil.getTime() - now.getTime() < 30 * 86_400_000 && <Badge status="PENDING">{t("Läuft bald ab")}</Badge>}</td>
                      <td><Badge status={d.status}>{t(DOC_STATUS_LABEL[d.status])}</Badge></td>
                      <td className="muted">{d.reviewNote}</td>
                      <td>
                        {manage && d.status !== "APPROVED" && (
                          <form action={deleteDocumentAction}>
                            <input type="hidden" name="documentId" value={d.id} />
                            <SubmitButton className="link" confirm={{ title: t("{name} löschen?", { name: d.title }), text: t("Das Dokument wird endgültig gelöscht."), yes: t("Löschen"), no: t("Abbrechen") }}>{t("Löschen")}</SubmitButton>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {manage && (
        <section className="card" id="hochladen">
          <h2>{t("Dokument hochladen")}</h2>
          <form action={uploadDocumentAction} className="stack">
            <div className="fields">
              <label>
                {t("Art")}{" "}<small>{t("welcher Nachweis")}</small>
                <select name="type" required defaultValue={sp.type && sp.type in DOCUMENT_LABELS ? sp.type : undefined} key={sp.type}>
                  {(Object.keys(DOCUMENT_LABELS) as DocumentType[]).map((k) => (
                    <option key={k} value={k}>{t(DOCUMENT_LABELS[k])}</option>
                  ))}
                </select>
              </label>
              <label>{t("Bezeichnung")}{" "}<small>{t("frei wählbar")}</small><input name="title" required placeholder={t("z. B. Taxikonzession Innsbruck")} /></label>
              <label>{t("Gültig bis")}{" "}<small>{t("optional")}</small><input name="validUntil" type="date" /></label>
            </div>
            <label>{t("Datei")}{" "}<small>{t("PDF, PNG oder JPEG, max. 5 MB")}</small><input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required /></label>
            <div><SubmitButton>{t("Hochladen")}</SubmitButton></div>
          </form>
        </section>
      )}
    </AppShell>
  );
}
