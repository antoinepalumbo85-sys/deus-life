import { NextResponse } from "next/server";
import { getLog, today, updateToday } from "@/lib/log";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  for (const k of ["shower", "reading", "stretch", "screens"]) if (typeof body[k] === "boolean") patch[k] = body[k];
  if (typeof body.pushups === "number") patch.pushups = Math.max(0, Math.min(2000, Math.round(body.pushups)));
  if (typeof body.water === "number") patch.water = Math.max(0, Math.min(20, Math.round(body.water)));
  for (const k of ["mood", "energy"]) {
    const v = Number(body[k]);
    if (v >= 1 && v <= 5) patch[k] = v;
  }
  if (body.focusBlock === true) {
    const log = await getLog();
    patch.focusBlocks = (log[today()]?.focusBlocks ?? 0) + 1;
  }
  return NextResponse.json(await updateToday(patch));
}
