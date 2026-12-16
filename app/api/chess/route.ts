import { NextResponse } from "next/server";
import { setChessUser } from "@/lib/chess";

export async function POST(req: Request) {
  const { username } = (await req.json().catch(() => ({}))) as { username?: string };
  if (!username?.trim()) return NextResponse.json({ error: "Indique ton pseudo." }, { status: 400 });
  try {
    return NextResponse.json({ user: await setChessUser(username) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
