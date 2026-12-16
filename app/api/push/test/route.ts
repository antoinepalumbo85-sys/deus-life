import { NextResponse } from "next/server";
import { sendAll } from "@/lib/push";

export async function POST() {
  const n = await sendAll("Deus Life", "Les notifications marchent 👌", "/");
  return NextResponse.json({ sent: n });
}
