import { NextResponse } from "next/server";
import { addSleepEvent, shortcutToken } from "@/lib/sleep";

// Appelé par le Raccourci iPhone : une simple URL avec ?type=bed|wake&token=…
// (le jeton peut aussi venir de l'en-tête x-deus-token). GET ou POST, au choix.
async function handle(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? req.headers.get("x-deus-token");
  if (!token || token !== (await shortcutToken())) return NextResponse.json({ error: "Jeton invalide." }, { status: 401 });
  const type = url.searchParams.get("type");
  if (type !== "bed" && type !== "wake") return NextResponse.json({ error: "type=bed ou type=wake" }, { status: 400 });
  await addSleepEvent(type);
  return NextResponse.json({ ok: true, type });
}

export const GET = handle;
export const POST = handle;
