"use client";

import Link from "next/link";
import { useState } from "react";
import { markNotificationsReadAction } from "@/app/actions";
import { usePopover } from "./ShellNav";
import { SubmitButton } from "./SubmitButton";

type Item = { id: string; title: string; body: string; at: string; when: string; href: string | null; unread: boolean };

/** Glocke mit Alle/Ungelesen. Aufbau nach „Vercel Notification Popover“ (21st.dev, Patrick Xin), im eigenen Stil. */
export function Bell({ items, labels }: {
  items: Item[];
  labels: { title: string; open: string; all: string; unread: string; none: string; noneUnread: string; gone: string; markAll: string };
}) {
  const ref = usePopover();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const unread = items.filter((i) => i.unread);
  const shown = onlyUnread ? unread : items;
  return (
    <details className="bell" ref={ref}>
      <summary aria-label={labels.open}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21h4" /></svg>
        {unread.length > 0 && <span className="nav-count">{unread.length}</span>}
      </summary>
      <div className="bell-pop" role="region" aria-label={labels.title}>
        <div className="bell-tabs">
          <button type="button" aria-pressed={!onlyUnread} onClick={() => setOnlyUnread(false)}>{labels.all}</button>
          <button type="button" aria-pressed={onlyUnread} onClick={() => setOnlyUnread(true)}>{labels.unread}{unread.length > 0 && ` ${unread.length}`}</button>
        </div>
        {shown.length === 0 ? <p className="bell-none">{onlyUnread && items.length > 0 ? labels.noneUnread : labels.none}</p> : (
          <ul>
            {shown.map((i) => {
              const inner = (
                <>
                  <strong>{i.title}{i.unread && <span className="new-dot" role="img" aria-label={labels.unread} />}</strong>
                  <span>{i.body}</span>
                  <small><time dateTime={i.at}>{i.when}</time>{!i.href && ` · ${labels.gone}`}</small>
                </>
              );
              return <li key={i.id}>{i.href ? <Link href={i.href} prefetch={false} onClick={() => ref.current?.removeAttribute("open")}>{inner}</Link> : <div>{inner}</div>}</li>;
            })}
          </ul>
        )}
        {unread.length > 0 && <form action={markNotificationsReadAction}><SubmitButton className="link">{labels.markAll}</SubmitButton></form>}
      </div>
    </details>
  );
}
