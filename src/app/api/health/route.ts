import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Für die Überwachung: Website und Datenbank antworten. */
export async function GET() {
  const ok = await db.$queryRaw`SELECT 1`.then(() => true, (e) => { console.error(e); return false; });
  return NextResponse.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
