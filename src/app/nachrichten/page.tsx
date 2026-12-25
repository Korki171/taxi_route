import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Route } from "@/components/market";
import { getI18n } from "@/server/i18n";
import { listConversations } from "@/server/services/messages";
import { requireOrgActor } from "@/server/web";

export default async function MessagesPage() {
  const actor = await requireOrgActor();
  if (actor.org.role === "DRIVER") redirect("/fahrer");
  const { t, f } = await getI18n();
  const list = await listConversations(actor);
  return (
    <AppShell actor={actor}>
      <h1>{t("Nachrichten")}</h1>
      <p className="sub">{t("Alle Gespräche zu Ihren Aufträgen. Ungelesene und offene Antworten stehen oben.")}</p>
      <AutoRefresh />
      {list.length === 0 ? (
        <p className="empty">{t("Noch keine Nachrichten. Rückfragen stellen Sie direkt beim jeweiligen Auftrag.")}</p>
      ) : (
        <ul className="inbox">
          {list.map((c) => (
            <li key={c.requestId + c.threadOrgId}>
              <Link href={`/boerse/auftrag/${c.requestId}#nachrichten`} className={c.unread ? "waiting unread" : c.waiting ? "waiting" : undefined}>
                <span className="inbox-head">
                  <strong>{c.withName}{c.unread && <span className="new-dot" role="img" aria-label={t("Ungelesen")} />}</strong>
                  <span className="muted"><Route from={c.pickupPlaceId} to={c.dropoffPlaceId} />, {f.dateTime(c.pickupAt)}</span>
                </span>
                <span className="inbox-body">{c.waiting ? "" : `${t("Sie")}: `}{c.body}</span>
                <span className="inbox-end">
                  <time dateTime={c.createdAt.toISOString()}>{f.dateTime(c.createdAt)}</time>
                  {c.waiting && <span className="badge warn">{t("Antwort offen")}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
