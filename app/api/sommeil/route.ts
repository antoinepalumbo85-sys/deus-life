import { NextResponse } from "next/server";
import { addSleepEvent, deleteManualNight, setManualNight } from "@/lib/sleep";

// Saisie depuis l'app (session requise) : boutons « Je me couche / Je me lève » ou nuit manuelle.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { action?: string; date?: string; bed?: string; wake?: string };
  if (b.action === "bed" || b.action === "wake") {
    await addSleepEvent(b.action);
    return NextResponse.json({ ok: true });
  }
  if (b.date && DATE.test(b.date) && b.bed && TIME.test(b.bed) && b.wake && TIME.test(b.wake)) {
    await setManualNight(b.date, b.bed, b.wake);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Saisie incomplète." }, { status: 400 });
}

export async function DELETE(req: Request) {
  const { date } = (await req.json().catch(() => ({}))) as { date?: string };
  if (date && DATE.test(date)) await deleteManualNight(date);
  return NextResponse.json({ ok: true });
}
