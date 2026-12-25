"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type NavItem = { href: string; label: string; icon: keyof typeof ICON; /** Ungelesenes */ count?: number };

/** Zeichen der unteren Leiste am Handy, 24er-Raster, nur Linien. */
const ICON = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  orders: "M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4zM14 6v2m0 3v2m0 3v2",
  chat: "M4 5h16v11H11l-5 4v-4H4z",
  car: "M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2m10-2v2",
  org: "M5 20V4h9v16M14 9h5v11M3 20h18M8 8h3M8 12h3M8 16h3",
  admin: "M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

function Icon({ name }: { name: keyof typeof ICON }) {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[name]} /></svg>;
}

/** Aufklappfeld der Kopfzeile: schließt bei Seitenwechsel, Escape und Klick daneben. */
export function usePopover() {
  const path = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { ref.current?.removeAttribute("open"); }, [path]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || !ref.current?.open) return;
      ref.current.removeAttribute("open");
      ref.current.querySelector("summary")?.focus();
    }
    function onClick(e: MouseEvent) {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.removeAttribute("open");
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return ref;
}

const Count = ({ n }: { n?: number }) => (n ? <span className="nav-count">{n}</span> : null);

/** Längster passender Pfad gewinnt; Unterseiten zählen zu ihrem Bereich. */
function currentHref(items: NavItem[], path: string) {
  const base = (h: string) => h.split("?")[0];
  return items
    .filter((i) => path === base(i.href) || path.startsWith(base(i.href) + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/**
 * Hauptnavigation der App. Auf breiten Bildschirmen eine Zeile mit Unterstrich unter der aktiven
 * Seite, darunter faltet sie sich in ein Menü, das die ganze Breite einnimmt (Fahrer am Handy).
 */
export function ShellNav({ items, name, scope, bell, labels, children }: {
  items: NavItem[];
  name: string;
  scope?: string;
  bell?: React.ReactNode;
  labels: { nav: string; menu: string; more: string; close: string; account: string };
  children: React.ReactNode;
}) {
  const path = usePathname();
  const current = currentHref(items, path);
  const [open, setOpen] = useState(false);
  const account = usePopover();

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const links = items.map((i) => (
    <Link key={i.href} href={i.href} aria-current={i.href === current ? "page" : undefined}>{i.label}<Count n={i.count} /></Link>
  ));

  return (
    <>
      <nav className="shell-nav" aria-label={labels.nav}>{links}</nav>
      {bell}
      <details className="shell-account" ref={account}>
        <summary aria-label={labels.account}>
          <span className="who-name">{name}</span>
          {scope && <span className="who-scope">{scope}</span>}
        </summary>
        <div className="shell-pop">{children}</div>
      </details>
      <button type="button" className="shell-burger" aria-expanded={open} aria-controls="shell-sheet" onClick={() => setOpen((o) => !o)}>
        {open ? labels.close : labels.menu}
      </button>
      {open && (
        <div id="shell-sheet" className="shell-sheet">
          <nav aria-label={labels.nav}>{links}</nav>
          {children}
        </div>
      )}
      {/* Am Handy: die wichtigsten Bereiche mit dem Daumen erreichbar */}
      {items.length > 1 && (
        <nav className="dock" aria-label={labels.nav}>
          {items.slice(0, 4).map((i) => (
            <Link key={i.href} href={i.href} aria-current={i.href === current ? "page" : undefined}><Icon name={i.icon} />{i.label}<Count n={i.count} /></Link>
          ))}
          <button type="button" aria-expanded={open} aria-controls="shell-sheet" onClick={() => { setOpen((o) => !o); window.scrollTo({ top: 0 }); }}><Icon name="more" />{open ? labels.close : labels.more}</button>
        </nav>
      )}
    </>
  );
}
