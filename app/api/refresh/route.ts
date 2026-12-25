import { NextResponse } from "next/server";
import { writeJson } from "@/lib/store";

// Vide les caches (ÉcoleDirecte, Strava, échecs) : la page suivante recharge tout.
const KEYS = ["grades-v3", "homework", "homework-details", "activities", "chess"];

export async function POST() {
  await Promise.all(KEYS.map((k) => writeJson(`cache-${k}`, null)));
  return NextResponse.json({ ok: true });
}
