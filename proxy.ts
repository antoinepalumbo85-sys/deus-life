import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, isValidSession } from "./lib/session";

export async function proxy(request: NextRequest) {
  if (await isValidSession(request.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/connexion", request.url));
}

export const config = {
  matcher: ["/((?!connexion|api/session|api/sleep|api/cron|_next|manifest.webmanifest|sw.js|icon|apple-icon|favicon).*)"],
};
