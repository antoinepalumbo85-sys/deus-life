import { readJson, writeJson } from "./store";

// API publique de chess.com (pas de compte ni de clé) : https://www.chess.com/news/view/published-data-api
const API = "https://api.chess.com/pub/player";
const HEADERS = { "User-Agent": "DeusLife/0.1 (app perso)" };
const CLASSES = ["rapid", "blitz", "bullet", "daily"] as const;
type Cls = (typeof CLASSES)[number];
export const CLASS_LABEL: Record<Cls, string> = { rapid: "Rapide", blitz: "Blitz", bullet: "Bullet", daily: "Quotidien" };

export async function getChessUser() {
  return (await readJson<string>("chess-user")) ?? "xeisos";
}

export async function setChessUser(u: string) {
  const user = u.trim().toLowerCase();
  const r = await fetch(`${API}/${encodeURIComponent(user)}`, { headers: HEADERS });
  if (r.status === 404) throw new Error("Pseudo introuvable sur chess.com.");
  if (!r.ok) throw new Error(`chess.com ne répond pas (HTTP ${r.status}).`);
  await writeJson("chess-user", user);
  await writeJson("cache-chess", null);
  return user;
}

export type ChessSeries = { cls: Cls; label: string; current: number | null; best: number | null; points: { t: number; r: number }[]; games: number };
export type Chess = { user: string; series: ChessSeries[]; last30: { win: number; draw: number; loss: number } };

const DRAWS = new Set(["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"]);

export async function fetchChess(): Promise<Chess | null> {
  const user = await getChessUser();
  if (!user) return null;
  const get = async (url: string) => {
    const r = await fetch(url, { headers: HEADERS, cache: "no-store" });
    if (!r.ok) throw new Error(`chess.com : HTTP ${r.status}`);
    return r.json();
  };
  const [stats, arch] = await Promise.all([get(`${API}/${user}/stats`), get(`${API}/${user}/games/archives`)]);
  const months: string[] = (arch.archives ?? []).slice(-6);
  const lists = await Promise.all(months.map((m) => get(m).catch(() => ({ games: [] }))));
  const games: any[] = lists.flatMap((l) => l.games ?? []).filter((g) => g.rules === "chess");

  const byCls = new Map<Cls, { t: number; r: number }[]>();
  const since = Date.now() / 1000 - 30 * 86400;
  const last30 = { win: 0, draw: 0, loss: 0 };
  for (const g of games) {
    const me = g.white?.username?.toLowerCase() === user ? g.white : g.black?.username?.toLowerCase() === user ? g.black : null;
    if (!me || !CLASSES.includes(g.time_class)) continue;
    if (g.rated !== false) {
      const arr = byCls.get(g.time_class) ?? [];
      arr.push({ t: g.end_time * 1000, r: me.rating });
      byCls.set(g.time_class, arr);
    }
    if (g.end_time >= since) {
      if (me.result === "win") last30.win++;
      else if (DRAWS.has(me.result)) last30.draw++;
      else last30.loss++;
    }
  }

  const series: ChessSeries[] = CLASSES.map((cls) => {
    const pts = (byCls.get(cls) ?? []).sort((a, b) => a.t - b.t);
    // Un point par jour : le classement en fin de journée.
    const daily = new Map<string, { t: number; r: number }>();
    for (const p of pts) daily.set(new Date(p.t).toISOString().slice(0, 10), p);
    const s = stats[`chess_${cls}`];
    return {
      cls,
      label: CLASS_LABEL[cls],
      current: s?.last?.rating ?? pts.at(-1)?.r ?? null,
      best: s?.best?.rating ?? null,
      points: [...daily.values()],
      games: pts.length,
    };
  }).filter((s) => s.current !== null || s.games > 0);
  series.sort((a, b) => b.games - a.games);
  return { user, series, last30 };
}
