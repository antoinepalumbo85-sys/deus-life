import { NextResponse } from "next/server";
import { startLogin } from "@/lib/ecoledirecte";

export async function POST(req: Request) {
  const { identifiant, motdepasse } = (await req.json().catch(() => ({}))) as Record<string, string>;
  if (!identifiant || !motdepasse) return NextResponse.json({ error: "Identifiant et mot de passe requis." }, { status: 400 });
  try {
    return NextResponse.json(await startLogin(identifiant, motdepasse));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
