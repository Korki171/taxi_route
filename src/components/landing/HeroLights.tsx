"use client";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Erste Seite: Im Dunkeln springen die Scheinwerfer an und beleuchten Wagen und Text (reines CSS, läuft auch ohne Skript).
 * Skript nur für zwei Zugaben: Beim Scrollen kommt der Wagen näher, der Zeiger auf dem Knopf löst die Lichthupe aus.
 */
export function HeroLights({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);

  useEffect(() => {
    const run = track.current, el = hero.current;
    if (!run || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onScroll = () => el.style.setProperty("--s", Math.min(1, scrollY / (run.offsetHeight - innerHeight)).toFixed(3));
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });

    // Erst wenn der Lichtstart durch ist, sonst stören sich die Abläufe
    let next = performance.now() + 4600;
    let timer = 0;
    const button = el.querySelector(".hp-btn");
    const flash = () => {
      const now = performance.now();
      if (now < next) return;
      next = now + 900;
      el.classList.add("is-lit", "is-flash");
      timer = window.setTimeout(() => el.classList.remove("is-flash"), 640);
    };
    button?.addEventListener("pointerenter", flash);
    return () => {
      removeEventListener("scroll", onScroll);
      button?.removeEventListener("pointerenter", flash);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="hp-track" ref={track}>
      <section className="hp-hero" ref={hero} aria-labelledby="hp-title">
        <div className="hp-van" aria-hidden="true">
          <i className="hp-body" /><i className="hp-lamp hp-lamp-l" /><i className="hp-lamp hp-lamp-r" />
          <b className="hp-glow hp-glow-l" /><b className="hp-glow hp-glow-r" />
        </div>
        <div className="hp-floor" aria-hidden="true" />
        {children}
        <div className="hp-fade" aria-hidden="true" />
      </section>
    </div>
  );
}
