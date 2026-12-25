"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Schmaler Balken oben, solange die nächste Seite lädt. Die alte Seite bleibt bis dahin stehen. */
export function NavProgress({ label }: { label: string }) {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [busy, setBusy] = useState(false);

  useEffect(() => setBusy(false), [here]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin || a.pathname.startsWith("/api/")) return;
      // Sprungmarken und die Seite selbst laden nichts
      if (a.pathname === location.pathname && a.search === location.search) return;
      setBusy(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBusy(false), 15_000);
    }
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      clearTimeout(timer);
    };
  }, []);

  return busy ? <div className="nav-progress" role="progressbar" aria-label={label} /> : null;
}
