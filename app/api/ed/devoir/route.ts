import { NextResponse } from "next/server";
import { setHomeworkDone } from "@/lib/ecoledirecte";
import { writeJson } from "@/lib/store";

export async function POST(req: Request) {
  const { id, done } = (await req.json().catch(() => ({}))) as { id?: string; done?: boolean };
  if (!id || !/^\d+$/.test(id) || typeof done !== "boolean") return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  try {
    await setHomeworkDone(id, done);
    await Promise.all([writeJson("cache-homework", null), writeJson("cache-homework-details", null)]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
