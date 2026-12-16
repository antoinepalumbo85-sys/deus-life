import { NextResponse } from "next/server";
import { addSleepEvent } from "@/lib/sleep";

// Appelé par le Raccourci iPhone. Protégé par un jeton propre au Raccourci,
// car le Raccourci n'a pas le cookie de session de l'app.
export async function POST(req: Request) {
  const token = req.headers.get("x-deus-token");
  if (!process.env.SHORTCUT_TOKEN || token !== process.env.SHORTCUT_TOKEN) {
    return NextResponse.json({ error: "Jeton invalide." }, { status: 401 });
  }
  const type = new URL(req.url).searchParams.get("type");
  if (type !== "bed" && type !== "wake") return NextResponse.json({ error: "type=bed ou type=wake" }, { status: 400 });
  await addSleepEvent(type);
  return NextResponse.json({ ok: true });
}
