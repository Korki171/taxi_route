"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type HeroRide = { route: string; facts: string; from: string; to: string };

/**
 * Erste Seite: Nachtfahrt als Film, daneben wandern Beispielfahrten von einem Betrieb zum anderen.
 * Der Film startet erst per Skript, damit er bei „weniger Bewegung“ und im Datensparmodus gar nicht geladen wird.
 */
export function HeroFilm({ rides, text, children }: { rides: HeroRide[]; text: { example: string; open: string; pause: string; play: string }; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [n, setN] = useState(0);
  const [taken, setTaken] = useState(false);

  useEffect(() => {
    const run = track.current, el = hero.current;
    if (!run || !el) return;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTaken(true);
      return;
    }
    setPlaying(true);
    const onScroll = () => el.style.setProperty("--s", Math.max(0, Math.min(1, scrollY / (run.offsetHeight - innerHeight))).toFixed(3));
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const v = film.current;
    if (!v) return;
    if (!playing) return v.pause();
    v.playbackRate = 0.7;
    v.play().catch(() => {}); // Stromsparmodus am iPhone verbietet Autoplay: dann bleibt das Standbild
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const take = setTimeout(() => setTaken(true), 2600);
    const next = setTimeout(() => { setN((n + 1) % rides.length); setTaken(false); }, 7400);
    return () => { clearTimeout(take); clearTimeout(next); };
  }, [playing, n, rides.length]);

  const ride = rides[n];
  return (
    <div className="hp-track" ref={track}>
      <section className="hp-hero" ref={hero} aria-labelledby="hp-title">
        <video className="hp-film" ref={film} src="/landing/film/nacht.mp4" poster="/landing/film/nacht.webp" muted loop playsInline preload="none" aria-hidden="true" />
        {children}
        <div className={taken ? "hp-ride is-taken" : "hp-ride"}>
          <small>{text.example}</small>
          <div key={n}>
            <p className="hp-ride-route">{ride.route}</p>
            <p>{ride.facts}</p>
            <ol><li>{ride.from}</li><li>{taken ? ride.to : text.open}</li></ol>
          </div>
        </div>
        <button type="button" className="hp-pause" onClick={() => setPlaying(!playing)} aria-label={playing ? text.pause : text.play}>
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M3 1.5 14 8 3 14.5z"} /></svg>
        </button>
        <div className="hp-fade" aria-hidden="true" />
      </section>
    </div>
  );
}
