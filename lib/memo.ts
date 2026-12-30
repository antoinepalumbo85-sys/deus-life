// Mémo : cartes de révision façon Anki (planificateur SM-2), repris de l'app « Mémo 2 ».
// Logique pure, utilisée côté navigateur (révisions) et côté serveur (rappels).

export type CardType = "b" | "in"; // basique, ou réponse à taper
export type Card = { id: number; d: number; f: string; b: string; ty: CardType; t: 0 | 1 | 2 | 3; due: number; iv: number; ease: number; left: number; lapses: number; sus?: boolean };
export type Deck = { id: number; name: string; dir?: "n" | "r" | "x" };
export type Cfg = { nd: number; rd: number; ls: string; rs: string; gi: number; ei: number; ez: number; ty: CardType };
export type MemoState = {
  decks: Deck[];
  cards: Card[];
  n: number;
  log: Record<number, number>;
  cfg: Cfg;
  dc: { d: number; n: Record<number, number>; r: Record<number, number> };
  v?: number; // date de la dernière modification (synchro entre appareils)
};

export const emptyMemo = (): MemoState => ({
  decks: [{ id: 1, name: "Par défaut" }],
  cards: [],
  n: 2,
  log: {},
  cfg: { nd: 20, rd: 200, ls: "1 10", rs: "10", gi: 1, ei: 4, ez: 250, ty: "in" },
  dc: { d: 0, n: {}, r: {} },
  v: 0,
});

// Jour « Anki » à l'heure de Paris : il change à 4 h du matin.
const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
function parisOffsetMs(ms: number) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return asUtc - Math.floor(ms / 6e4) * 6e4;
}
export const memoDay = (ms = Date.now()) => Math.floor((ms + parisOffsetMs(ms) - 144e5) / 864e5);
const M = (min: number) => Date.now() + min * 6e4;
const P = (s: string) => String(s).trim().split(/\s+/).map(Number).filter((x) => x > 0);
export const isLearning = (c: Card) => c.t === 1 || c.t === 3;

/** Compteurs du jour, remis à zéro quand le jour change. */
export function dayCounters(S: MemoState) {
  const d = memoDay();
  if (S.dc.d !== d) S.dc = { d, n: {}, r: {} };
  return S.dc;
}

export function counts(S: MemoState, deck: number) {
  const C = S.cards.filter((c) => c.d === deck && !c.sus), D = dayCounters(S), t = memoDay(), soon = Date.now() + 12e5;
  return {
    nw: Math.min(C.filter((c) => c.t === 0).length, Math.max(0, S.cfg.nd - (D.n[deck] || 0))),
    lr: C.filter((c) => isLearning(c) && c.due <= soon).length,
    rv: Math.min(C.filter((c) => c.t === 2 && c.due <= t).length, Math.max(0, S.cfg.rd - (D.r[deck] || 0))),
  };
}

/** Total des cartes à étudier aujourd'hui, tous paquets confondus. */
export function dueTotal(S: MemoState | null) {
  if (!S) return { total: 0, cards: 0, review: 0, fresh: 0 };
  let review = 0, fresh = 0;
  for (const d of S.decks) { const k = counts(S, d.id); review += k.lr + k.rv; fresh += k.nw; }
  return { total: review + fresh, cards: S.cards.length, review, fresh };
}

// Ordre d'Anki : apprentissage échu, révisions, nouvelles, puis apprentissage à venir (20 min).
export function pick(S: MemoState, deck: number): Card | null {
  const C = S.cards.filter((c) => c.d === deck && !c.sus), D = dayCounters(S), t = memoDay(), n = Date.now(), by = (a: Card, b: Card) => a.due - b.due;
  const L = C.filter((c) => isLearning(c) && c.due <= n).sort(by);
  if (L[0]) return L[0];
  if ((D.r[deck] || 0) < S.cfg.rd) { const R = C.filter((c) => c.t === 2 && c.due <= t).sort(by); if (R[0]) return R[0]; }
  if ((D.n[deck] || 0) < S.cfg.nd) { const N = C.filter((c) => c.t === 0); if (N[0]) return N[0]; }
  return C.filter((c) => isLearning(c) && c.due <= n + 12e5).sort(by)[0] || null;
}

/** Planificateur SM-2 d'Anki. r : 1 À revoir, 2 Difficile, 3 Bien, 4 Facile. */
export function next(S: MemoState, c: Card, r: 1 | 2 | 3 | 4) {
  const g = S.cfg, t = memoDay();
  const o = { t: c.t, due: c.due, iv: c.iv || 0, ease: c.ease || g.ez / 100, left: c.left || 0, lapses: c.lapses || 0 };
  if (c.t === 2) {
    const dl = Math.max(0, t - c.due), i = c.iv, e = o.ease;
    const i2 = Math.max(Math.round((i + dl / 4) * 1.2), i + 1), i3 = Math.max(Math.round((i + dl / 2) * e), i2 + 1), i4 = Math.max(Math.round((i + dl) * e * 1.3), i3 + 1);
    if (r === 1) {
      o.lapses++; o.ease = Math.max(1.3, e - 0.2); o.iv = 1;
      const rs = P(g.rs);
      if (rs.length) { o.t = 3; o.left = 0; o.due = M(rs[0]); } else o.due = t + 1;
    } else {
      o.iv = [0, 0, i2, i3, i4][r]; o.due = t + o.iv;
      if (r === 2) o.ease = Math.max(1.3, e - 0.15);
      if (r === 4) o.ease = e + 0.15;
    }
    return o;
  }
  const relearn = c.t === 3, st = relearn ? P(g.rs) : P(g.ls), l = c.t === 0 ? 0 : o.left;
  const grad = (iv: number) => { o.t = 2; o.iv = iv; o.due = t + iv; return o; };
  if (r === 1) { o.t = relearn ? 3 : 1; o.left = 0; o.due = M(st[0] || 1); }
  else if (r === 2) { o.t = relearn ? 3 : 1; o.left = l; const d = l === 0 && st.length > 1 ? (st[0] + st[1]) / 2 : l === 0 ? (st[0] || 1) * 1.5 : st[l]; o.due = M(Math.min(d, 1440)); }
  else if (r === 3) { if (l + 1 < st.length) { o.t = relearn ? 3 : 1; o.left = l + 1; o.due = M(st[l + 1]); } else grad(relearn ? c.iv : g.gi); }
  else grad(relearn ? c.iv + 1 : g.ei);
  return o;
}

/** Délai affiché sous chaque bouton de note. */
export function delayLabel(S: MemoState, c: Card, r: 1 | 2 | 3 | 4) {
  const o = next(S, c, r);
  let m = o.t === 2 ? (o.due - memoDay()) * 1440 : (o.due - Date.now()) / 6e4;
  m = Math.max(1, Math.round(m));
  return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : m < 43200 ? `${Math.round(m / 1440)} j`
    : m < 525600 ? `${(m / 43200).toFixed(1).replace(".0", "")} mois` : `${(m / 525600).toFixed(1).replace(".0", "")} an`;
}

// Vérification de la réponse tapée : souple sur la casse, les espaces, la ponctuation finale et les parenthèses.
const norm = (s: string) => String(s).toLowerCase().replace(/\s+/g, " ").replace(/[\s.!?;:,]+$/, "").trim();
const deacc = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function checkAnswer(typed: string, answer: string): { k: "ok" | "ko" | "" ; m: string } {
  const T = norm(typed);
  if (!T) return { k: "ko", m: "Pas de réponse saisie" };
  const lines = String(answer).split(/\n/).map((x) => x.trim()).filter(Boolean);
  const cands = new Set([norm(answer)]);
  lines.forEach((l) => { cands.add(norm(l)); cands.add(norm(l.replace(/\([^)]*\)/g, ""))); });
  if (cands.has(T)) return { k: "ok", m: "✓ Bonne réponse" };
  if ([...cands].some((c) => deacc(c) === deacc(T))) return { k: "ko", m: `Presque : attention aux accents. Ta réponse : ${typed}` };
  const main = norm((lines[0] || "").replace(/\([^)]*\)/g, ""));
  if (main.split(" ").length > 5) return { k: "", m: `Ta réponse : « ${typed} ». Compare avec la réponse, puis note-toi.` };
  return { k: "ko", m: `✗ Ta réponse : ${typed}` };
}

export function validMemo(x: unknown): x is MemoState {
  const s = x as MemoState;
  return Boolean(s && Array.isArray(s.decks) && Array.isArray(s.cards) && s.cfg && typeof s.n === "number" && s.log && s.dc);
}
