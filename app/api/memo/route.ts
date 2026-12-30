import { NextResponse } from "next/server";
import { readJson, writeJson } from "@/lib/store";
import { validMemo, type MemoState } from "@/lib/memo";

// Cartes Mémo, gardées sur le serveur pour être les mêmes sur PC et téléphone.
export async function GET() {
  return NextResponse.json({ state: await readJson<MemoState>("memo") });
}

export async function PUT(req: Request) {
  const text = await req.text();
  if (text.length > 900_000) return NextResponse.json({ error: "Trop de cartes d'un coup (limite ~900 Ko)." }, { status: 413 });
  let s: unknown;
  try { s = JSON.parse(text); } catch { return NextResponse.json({ error: "JSON invalide." }, { status: 400 }); }
  if (!validMemo(s)) return NextResponse.json({ error: "Format inattendu." }, { status: 400 });
  const cur = await readJson<MemoState>("memo");
  // La version la plus récente gagne (évite qu'un vieil onglet écrase des révisions récentes).
  if (cur?.v && s.v && cur.v > s.v) return NextResponse.json({ state: cur, stale: true });
  await writeJson("memo", s);
  return NextResponse.json({ ok: true, v: s.v });
}
