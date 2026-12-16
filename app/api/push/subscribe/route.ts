import { NextResponse } from "next/server";
import { addSubscription, removeSubscription, vapid } from "@/lib/push";

export async function GET() {
  return NextResponse.json({ publicKey: (await vapid()).publicKey });
}

export async function POST(req: Request) {
  const sub = await req.json().catch(() => null);
  if (!sub?.endpoint || !sub?.keys?.p256dh) return NextResponse.json({ error: "Abonnement invalide." }, { status: 400 });
  await addSubscription(sub);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { endpoint } = (await req.json().catch(() => ({}))) as { endpoint?: string };
  if (endpoint) await removeSubscription(endpoint);
  return NextResponse.json({ ok: true });
}
