"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Lädt die Daten der Seite regelmäßig neu, damit neue Aufträge und Angebote von selbst erscheinen.
 * Nur im sichtbaren Tab und nicht, während jemand ein Feld ausfüllt. Eingaben und Scrollposition bleiben.
 */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (document.activeElement?.matches("input, select, textarea")) return;
      router.refresh();
    };
    const id = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router, seconds]);
  return null;
}
