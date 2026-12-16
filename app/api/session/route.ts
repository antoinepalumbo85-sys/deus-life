import { NextResponse } from "next/server";
import { COOKIE, createSessionValue, maxAgeSeconds } from "@/lib/session";

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  const expected = process.env.APP_PASSWORD;
  if (!expected) return NextResponse.json({ error: "APP_PASSWORD n'est pas défini sur le serveur." }, { status: 500 });
  if (password !== expected) return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createSessionValue(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
  return res;
}
