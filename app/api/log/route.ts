import { NextResponse } from "next/server";
import { getLog, today, updateToday } from "@/lib/log";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  if (typeof body.shower === "boolean") patch.shower = body.shower;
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
