import { NextResponse } from "next/server";
import { answerQcm } from "@/lib/ecoledirecte";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as any;
  const { identifiant, motdepasse, choice, ctx } = body ?? {};
  if (!identifiant || !motdepasse || !choice || !ctx) return NextResponse.json({ error: "Requête incomplète." }, { status: 400 });
  try {
    return NextResponse.json({ status: "ok", ...(await answerQcm(identifiant, motdepasse, choice, ctx)) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
