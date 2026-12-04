"use client";

import { useEffect, useRef, useState } from "react";

export type NameSignText = { show: string; close: string; hint: string };

type WakeLock = { release: () => Promise<void> };

/**
 * Digitales Namensschild für die Abholung am Flughafen oder Bahnhof: Name des Fahrgasts groß und
 * kontrastreich auf dem ganzen Bildschirm, darunter der Auftraggeber. Der Bildschirm bleibt an,
 * solange das Schild offen ist. Antippen schließt es.
 */
export function NameSign({ name, from, text }: { name: string; from?: string | null; text: NameSignText }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const lock = useRef<WakeLock | null>(null);

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    el?.requestFullscreen?.().catch(() => {});
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
    nav.wakeLock?.request("screen").then((l) => (lock.current = l)).catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lock.current?.release().catch(() => {});
      lock.current = null;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [open]);

  return (
    <>
      <button type="button" className="big secondary" onClick={() => setOpen(true)}>{text.show}</button>
      {open && (
        <div ref={ref} className="name-sign" role="dialog" aria-modal="true" aria-label={text.show} onClick={() => setOpen(false)}>
          <p className="name-sign-name">{name}</p>
          {from && <p className="name-sign-from">{from}</p>}
          <p className="name-sign-hint">{text.hint}</p>
          <button type="button" className="name-sign-close" onClick={() => setOpen(false)}>{text.close}</button>
        </div>
      )}
    </>
  );
}
