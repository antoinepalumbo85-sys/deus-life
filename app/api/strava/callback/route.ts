import { NextResponse } from "next/server";
import { exchangeCode } from "@/lib/strava";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/reglages?strava=refus", url.origin));
  try {
    await exchangeCode(code);
    return NextResponse.redirect(new URL("/reglages?strava=ok", url.origin));
  } catch {
    return NextResponse.redirect(new URL("/reglages?strava=erreur", url.origin));
  }
}
