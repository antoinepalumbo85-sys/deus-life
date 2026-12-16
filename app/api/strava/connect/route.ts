import { NextResponse } from "next/server";
import { authorizeUrl, stravaConfigured } from "@/lib/strava";

export async function GET(req: Request) {
  if (!stravaConfigured()) return NextResponse.json({ error: "STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET manquants." }, { status: 500 });
  return NextResponse.redirect(authorizeUrl(new URL(req.url).origin));
}
