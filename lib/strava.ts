import "server-only";
import { readJson, writeJson } from "./store";

// La montre Suunto envoie déjà chaque séance sur Strava : l'app lit Strava directement.
// Il faut une "application API" Strava personnelle (gratuite) : https://www.strava.com/settings/api

const TOKEN_KEY = "strava-token";
type Token = { access_token: string; refresh_token: string; expires_at: number };

export type Activity = {
  id: string;
  date: string;
  name: string;
  type: string;
  distanceKm: number;
  movingSecs: number;
  paceSecPerKm: number | null;
};

export function stravaConfigured() {
  return Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET);
}

export async function stravaConnected() {
  return Boolean(await readJson<Token>(TOKEN_KEY));
}

export function authorizeUrl(origin: string) {
  const p = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID ?? "",
    redirect_uri: `${origin}/api/strava/callback`,
    response_type: "code",
    approval_prompt: "auto",
    scope: "activity:read_all",
  });
  return `https://www.strava.com/oauth/authorize?${p}`;
}

async function tokenRequest(params: Record<string, string>): Promise<Token> {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.STRAVA_CLIENT_ID ?? "",
      client_secret: process.env.STRAVA_CLIENT_SECRET ?? "",
      ...params,
    }),
  });
  if (!res.ok) throw new Error(`Strava a refusé la connexion (${res.status}).`);
  const j = await res.json();
  const t = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at };
  await writeJson(TOKEN_KEY, t);
  return t;
}

export const exchangeCode = (code: string) => tokenRequest({ code, grant_type: "authorization_code" });

async function accessToken() {
  const t = await readJson<Token>(TOKEN_KEY);
  if (!t) throw new Error("Strava n'est pas connecté.");
  if (t.expires_at * 1000 > Date.now() + 60_000) return t.access_token;
  return (await tokenRequest({ grant_type: "refresh_token", refresh_token: t.refresh_token })).access_token;
}

export async function fetchActivities(days = 60): Promise<Activity[]> {
  const after = Math.floor((Date.now() - days * 864e5) / 1000);
  const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Strava a répondu ${res.status}.`);
  const rows = (await res.json()) as any[];
  return rows
    .map((r) => {
      const distanceKm = (r.distance ?? 0) / 1000;
      const movingSecs = r.moving_time ?? 0;
      const type = r.sport_type ?? r.type ?? "Workout";
      return {
        id: String(r.id),
        date: String(r.start_date_local ?? "").slice(0, 10),
        name: r.name ?? type,
        type,
        distanceKm,
        movingSecs,
        paceSecPerKm: distanceKm > 0.5 && /run/i.test(type) ? movingSecs / distanceKm : null,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
