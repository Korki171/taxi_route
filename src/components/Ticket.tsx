import type { RideKind } from "@prisma/client";
import Link from "next/link";
import { RIDE_KIND_LABEL } from "@/lib/labels";
import { placeName } from "@/lib/places";
import { getI18n } from "@/server/i18n";

/** Strecke als Linie mit zwei Halten in der Farbe der Fahrtart (Klasse k-… am Elternelement). */
export async function Stops({ from, to }: { from: string; to: string }) {
  const { t } = await getI18n();
  return (
    <span className="stops">
      <span className="stop">{t(placeName(from))}</span>
      <span className="sr-only"> → </span>
      <span className="stop">{t(placeName(to))}</span>
    </span>
  );
}

/**
 * Ein Auftrag als Zeile: Tag und Uhrzeit, Strecke mit zwei Halten, rechts Preis und Aktion. Mit rideId zeigt die Karte daneben die Strecke.
 * Die Farbe steht für die Fahrtart; sie steht immer auch als Wort dabei.
 */
export async function Ticket({ kind, at, window: win, from, to, href, facts, note, side, tag, rideId }: {
  kind: RideKind; at: Date; window?: number; from: string; to: string; href: string;
  facts: React.ReactNode; note: React.ReactNode; side: React.ReactNode; tag?: React.ReactNode; rideId?: string;
}) {
  const { t, f } = await getI18n();
  return (
    <li className={`ticket k-${kind}`} data-ride={rideId}>
      <div className="tk-stub">
        <span className="tk-day">{f.day(at)}</span>
        <span className="tk-time">{f.time(at)}</span>
        {win ? <span className="tk-win">± {win} min</span> : null}
      </div>
      <div className="tk-main">
        <p className="tk-top"><span className="kind-tag">{t(RIDE_KIND_LABEL[kind])}</span>{tag}</p>
        <Link href={href} className="tk-route"><Stops from={from} to={to} /></Link>
        <div className="tk-facts">{facts}</div>
        <div className="tk-note">{note}</div>
      </div>
      <div className="tk-side">{side}</div>
    </li>
  );
}
