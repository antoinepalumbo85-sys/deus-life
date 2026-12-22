import "server-only";
import { randomUUID } from "crypto";
import { readJson, writeJson } from "./store";

// Client pour l'API interne (non officielle) d'ÉcoleDirecte.
// Référence : documentation communautaire https://github.com/Scolup/docsdirecte (v7.12.1).
// Le mot de passe n'est jamais stocké : après la première connexion on garde
// seulement un "access token" de renouvellement, comme l'app mobile officielle.

const BASE = "https://api.ecoledirecte.com/v3";
const V = "7.12.1";
// Même empreinte qu'un navigateur sur ecoledirecte.com, comme École Directe Plus.
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";
const BROWSER = { "User-Agent": UA, Origin: "https://www.ecoledirecte.com", Referer: "https://www.ecoledirecte.com/" };

type EdResponse<T = any> = { code: number; token?: string; token2fa?: string; message?: string; data: T };

export type EdSession = {
  identifiant: string;
  uuid: string;
  accountId: number;
  token: string;
  token2fa?: string;
  accessToken: string;
  fa?: { cn: string; cv: string };
  prenom?: string;
  updatedAt: string;
};

export type QcmChallenge = {
  question: string;
  propositions: { label: string; value: string }[];
  ctx: { token: string; token2fa: string; gtk: string; cookie: string; uuid: string };
};

const SESSION_KEY = "ed-session";

const b64decode = (s: string) => Buffer.from(s, "base64").toString("utf8");

// Corps "data={json}" non ré-encodé, comme le site officiel et École Directe Plus.
function form(data: unknown) {
  return "data=" + JSON.stringify(data);
}

async function gtk(): Promise<{ gtk: string; cookie: string }> {
  const res = await fetch(`${BASE}/login.awp?gtk=1&v=${V}`, { headers: BROWSER });
  const cookies = res.headers.getSetCookie?.() ?? [];
  const pairs = cookies.map((c) => c.split(";")[0]);
  const gtkPair = pairs.find((p) => p.startsWith("GTK="));
  if (!gtkPair) throw new Error("ÉcoleDirecte n'a pas renvoyé de cookie GTK.");
  return { gtk: gtkPair.slice(4), cookie: pairs.join("; ") };
}

async function post<T = any>(
  path: string,
  data: unknown,
  headers: Record<string, string> = {},
): Promise<EdResponse<T>> {
  const res = await fetch(`${BASE}${path}${path.includes("?") ? "&" : "?"}v=${V}`, {
    method: "POST",
    headers: {
      ...BROWSER,
      "Content-Type": "application/x-www-form-urlencoded",
      ...headers,
    },
    body: form(data),
  });
  const text = await res.text();
  let json: EdResponse<T>;
  try {
    json = JSON.parse(text) as EdResponse<T>;
  } catch {
    throw new Error(`Réponse ÉcoleDirecte illisible (HTTP ${res.status}${text ? "" : ", vide"}).`);
  }
  // Les jetons arrivent dans les en-têtes de réponse (x-token, 2fa-token).
  json.token = res.headers.get("x-token") || json.token;
  json.token2fa = res.headers.get("2fa-token") || undefined;
  return json;
}

function sessionFrom(r: EdResponse, identifiant: string, uuid: string): EdSession {
  const acc = r.data?.accounts?.[0];
  if (!acc || !r.token) throw new Error("Connexion ÉcoleDirecte : compte introuvable dans la réponse.");
  return {
    identifiant,
    uuid,
    accountId: acc.id,
    token: r.token,
    token2fa: r.token2fa,
    accessToken: acc.accessToken ?? acc.access_token ?? acc.accesstoken ?? "",
    prenom: acc.prenom,
    updatedAt: new Date().toISOString(),
  };
}

/** Étape 1 : identifiant + mot de passe. Renvoie "ok" ou un QCM de sécurité à résoudre. */
export async function startLogin(
  identifiant: string,
  motdepasse: string,
): Promise<{ status: "ok"; prenom?: string } | { status: "qcm"; challenge: QcmChallenge }> {
  const existing = await readJson<EdSession>(SESSION_KEY);
  const uuid = existing?.uuid ?? randomUUID();
  const g = await gtk();
  const loginHeaders = { "X-Gtk": g.gtk, Cookie: g.cookie };
  const r = await post("/login.awp", {
    identifiant: encodeURIComponent(identifiant),
    motdepasse: encodeURIComponent(motdepasse),
    sesouvenirdemoi: true,
    isReLogin: false,
    uuid,
    fa: existing?.fa ? [existing.fa] : [],
  }, loginHeaders);

  if (r.code === 200) {
    const s = { ...sessionFrom(r, identifiant, uuid), fa: existing?.fa };
    await writeJson(SESSION_KEY, s);
    return { status: "ok", prenom: s.prenom };
  }
  if (r.code === 250 && r.token) {
    const auth = { "X-Token": r.token, "2FA-Token": r.token2fa ?? "" };
    const q = await post("/connexion/doubleauth.awp?verbe=get", {}, auth);
    if (q.code !== 200) throw new Error(q.message || `Impossible de récupérer la question de sécurité (code ${q.code}).`);
    return {
      status: "qcm",
      challenge: {
        question: b64decode(q.data.question),
        propositions: (q.data.propositions as string[]).map((p) => ({ label: b64decode(p), value: p })),
        ctx: { token: q.token ?? r.token, token2fa: q.token2fa ?? r.token2fa ?? "", gtk: g.gtk, cookie: g.cookie, uuid },
      },
    };
  }
  if (r.code === 505) throw new Error("Identifiant ou mot de passe incorrect.");
  throw new Error(r.message || `Connexion refusée (code ${r.code}).`);
}

/** Étape 2 : réponse au QCM. `choice` est la proposition telle que reçue, en Base64. */
export async function answerQcm(
  identifiant: string,
  motdepasse: string,
  choice: string,
  ctx: QcmChallenge["ctx"],
): Promise<{ prenom?: string }> {
  // Garde-fou : ÉcoleDirecte bloque le compte si la réponse n'est pas en Base64.
  if (!/^[A-Za-z0-9+/]+=*$/.test(choice)) throw new Error("Réponse invalide.");
  const auth = { "X-Token": ctx.token, "2FA-Token": ctx.token2fa };
  const a = await post("/connexion/doubleauth.awp?verbe=post", { choix: choice }, auth);
  if (a.code !== 200 || !a.data?.cn) throw new Error(a.message || "Mauvaise réponse à la question de sécurité.");
  const fa = { cn: a.data.cn, cv: a.data.cv };

  // Nouveau GTK pour la connexion finale.
  const g = await gtk();
  const r = await post("/login.awp", {
    identifiant: encodeURIComponent(identifiant),
    motdepasse: encodeURIComponent(motdepasse),
    sesouvenirdemoi: true,
    isReLogin: false,
    uuid: ctx.uuid,
    fa: [{ ...fa, uniq: false }],
  }, { "X-Gtk": g.gtk, Cookie: g.cookie, "X-Token": a.token ?? ctx.token, "2FA-Token": a.token2fa ?? ctx.token2fa });
  if (r.code !== 200) throw new Error(r.message || `Connexion refusée après le QCM (code ${r.code}).`);
  const s = { ...sessionFrom(r, identifiant, ctx.uuid), fa };
  await writeJson(SESSION_KEY, s);
  return { prenom: s.prenom };
}

async function renew(s: EdSession): Promise<EdSession> {
  if (!s.accessToken) throw new Error("Session ÉcoleDirecte expirée : reconnecte-toi dans Réglages.");
  const g = await gtk();
  const r = await post("/login.awp", {
    identifiant: s.identifiant,
    uuid: s.uuid,
    isReLogin: true,
    typeCompte: "E",
    accesstoken: s.accessToken,
  }, { "X-Gtk": g.gtk, Cookie: g.cookie });
  if (r.code !== 200) throw new Error("Session ÉcoleDirecte expirée : reconnecte-toi dans Réglages.");
  const next = { ...sessionFrom(r, s.identifiant, s.uuid), fa: s.fa };
  if (!next.accessToken) next.accessToken = s.accessToken;
  await writeJson(SESSION_KEY, next);
  return next;
}

async function call<T = any>(path: (id: number) => string, data: unknown): Promise<T> {
  let s = await readJson<EdSession>(SESSION_KEY);
  if (!s) throw new Error("ÉcoleDirecte n'est pas connecté.");
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await post<T>(path(s.accountId), data, { "X-Token": s.token, "2FA-Token": s.token2fa ?? "" });
    if (r.code === 200) {
      if (r.token && r.token !== s.token) await writeJson(SESSION_KEY, { ...s, token: r.token, token2fa: r.token2fa ?? s.token2fa });
      return r.data;
    }
    if (attempt === 0 && (r.code === 520 || r.code === 525 || r.code === 516)) {
      s = await renew(s);
      continue;
    }
    throw new Error(r.message || `Erreur ÉcoleDirecte (code ${r.code}).`);
  }
  throw new Error("Erreur ÉcoleDirecte.");
}

export async function isConnected() {
  return Boolean(await readJson<EdSession>(SESSION_KEY));
}

// ---------- Notes ----------

export type SubjectAverage = { code: string; name: string; average: number | null; count: number };
export type Grades = {
  period: string;
  periodEnd?: string;
  general: number | null;
  subjects: SubjectAverage[];
  latest: { subject: string; title: string; date: string; value: string; outOf: string }[];
  all?: { key: string; subject: string; value: string; outOf: string }[];
  details?: SubjectDetail[];
};

export type NoteDetail = { key: string; title: string; date: string; value: number; outOf: number; coef: number };
export type SubjectDetail = { code: string; name: string; coef: number; notes: NoteDetail[] };

const num = (v: unknown) => {
  if (v === null || v === undefined) return NaN;
  return parseFloat(String(v).replace(",", "."));
};

export async function fetchGrades(): Promise<Grades> {
  const d = await call<any>((id) => `/eleves/${id}/notes.awp?verbe=get`, { anneeScolaire: "" });
  const periods: any[] = (d.periodes ?? []).filter((p: any) => !p.annuel && !p.examenBlanc);
  const today = new Date().toISOString().slice(0, 10);
  const current = periods.find((p) => p.dateDebut <= today && today <= p.dateFin) ?? periods[0];
  const code = current?.codePeriode;
  const notes: any[] = (d.notes ?? []).filter((n: any) => n.codePeriode === code && !n.nonSignificatif);

  const bySubject = new Map<string, { name: string; sum: number; w: number; count: number }>();
  for (const n of notes) {
    const v = num(n.valeur);
    const sur = num(n.noteSur) || 20;
    if (Number.isNaN(v)) continue; // Abs, Disp, compétences…
    const coef = num(n.coef) > 0 ? num(n.coef) : 1;
    const e = bySubject.get(n.codeMatiere) ?? { name: n.libelleMatiere, sum: 0, w: 0, count: 0 };
    e.sum += (v / sur) * 20 * coef;
    e.w += coef;
    e.count += 1;
    bySubject.set(n.codeMatiere, e);
  }

  // Moyennes toujours recalculées par l'app à partir des notes, sans attendre
  // que l'établissement publie les siennes. On ne garde d'ED que les coefficients de matière.
  const disciplines: any[] = current?.ensembleMatieres?.disciplines ?? [];
  const subjectCoef = new Map<string, number>();
  for (const dsc of disciplines) {
    const c = num(dsc.coef);
    if (!dsc.groupeMatiere && c > 0) subjectCoef.set(dsc.codeMatiere, c);
  }

  const subjects: SubjectAverage[] = [...bySubject.entries()].map(([c, e]) => ({
    code: c,
    name: e.name,
    average: e.w ? Math.round((e.sum / e.w) * 100) / 100 : null,
    count: e.count,
  }));
  subjects.sort((a, b) => (b.average ?? 0) - (a.average ?? 0));

  let gSum = 0;
  let gW = 0;
  for (const sub of subjects) {
    if (sub.average === null) continue;
    const w = subjectCoef.get(sub.code) ?? 1;
    gSum += sub.average * w;
    gW += w;
  }
  const general = gW ? Math.round((gSum / gW) * 100) / 100 : null;

  const latest = [...notes]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 6)
    .map((n) => ({ subject: n.libelleMatiere, title: n.devoir, date: n.date, value: n.valeur, outOf: n.noteSur }));

  // Détail des notes par matière, pour l'affichage et le simulateur.
  const detailMap = new Map<string, SubjectDetail>();
  for (const dsc of disciplines) {
    if (dsc.groupeMatiere || !dsc.codeMatiere) continue;
    detailMap.set(dsc.codeMatiere, { code: dsc.codeMatiere, name: dsc.discipline ?? dsc.codeMatiere, coef: subjectCoef.get(dsc.codeMatiere) ?? 1, notes: [] });
  }
  for (const n of notes) {
    const v = num(n.valeur);
    if (Number.isNaN(v)) continue;
    const e: SubjectDetail = detailMap.get(n.codeMatiere) ?? { code: n.codeMatiere, name: n.libelleMatiere, coef: subjectCoef.get(n.codeMatiere) ?? 1, notes: [] };
    e.name = n.libelleMatiere ?? e.name;
    e.notes.push({
      key: [n.id ?? "", n.codeMatiere, n.devoir, n.date, n.valeur].join("|"),
      title: String(n.devoir ?? ""),
      date: String(n.date ?? ""),
      value: v,
      outOf: num(n.noteSur) || 20,
      coef: num(n.coef) > 0 ? num(n.coef) : 1,
    });
    detailMap.set(n.codeMatiere, e);
  }
  const details = [...detailMap.values()]
    .map((x) => ({ ...x, notes: x.notes.sort((a, b) => b.date.localeCompare(a.date)) }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  // Toutes les notes de la période, avec une clé stable, pour repérer les nouvelles.
  const all = notes.map((n) => ({
    key: [n.id ?? "", n.codeMatiere, n.devoir, n.date, n.valeur].join("|"),
    subject: String(n.libelleMatiere ?? ""),
    value: String(n.valeur ?? ""),
    outOf: String(n.noteSur ?? "20"),
  }));

  return { period: current?.periode ?? "Période en cours", periodEnd: current?.dateFin, general, subjects, latest, all, details };
}

// ---------- Devoirs ----------

export type Homework = { date: string; subject: string; isTest: boolean; done: boolean };

export async function fetchHomework(): Promise<Homework[]> {
  const d = await call<Record<string, any[]>>((id) => `/Eleves/${id}/cahierdetexte.awp?verbe=get`, {});
  const out: Homework[] = [];
  for (const [date, items] of Object.entries(d ?? {})) {
    for (const it of items ?? []) {
      out.push({ date, subject: it.matiere, isTest: Boolean(it.interrogation), done: Boolean(it.effectue) });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// ---------- Devoirs détaillés (contenu) ----------

export type HomeworkDetail = Homework & { id: string; content: string; givenOn?: string };

const stripHtml = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** Devoirs à venir avec leur contenu (un appel par jour, 10 jours au plus). */
export async function fetchHomeworkDetails(): Promise<HomeworkDetail[]> {
  const list = await fetchHomework();
  const dates = [...new Set(list.map((h) => h.date))].sort().slice(0, 10);
  const out: HomeworkDetail[] = [];
  for (const date of dates) {
    try {
      const d = await call<any>((id) => `/Eleves/${id}/cahierdetexte/${date}.awp?verbe=get`, {});
      for (const mt of d?.matieres ?? []) {
        const af = mt.aFaire;
        if (!af) continue;
        out.push({
          id: String(af.idDevoir ?? `${date}-${mt.codeMatiere}`),
          date,
          subject: mt.matiere,
          isTest: Boolean(mt.interrogation),
          done: Boolean(af.effectue),
          content: af.contenu ? stripHtml(b64decode(af.contenu)) : "",
          givenOn: af.donneLe,
        });
      }
    } catch {
      for (const h of list.filter((x) => x.date === date)) out.push({ ...h, id: `${date}-${h.subject}`, content: "" });
    }
  }
  return out;
}

/** Coche ou décoche un devoir comme fait, sur ÉcoleDirecte. */
export async function setHomeworkDone(id: string, done: boolean) {
  await call((accId) => `/Eleves/${accId}/cahierdetexte.awp?verbe=put`, {
    idDevoirsEffectues: done ? [Number(id)] : [],
    idDevoirsNonEffectues: done ? [] : [Number(id)],
  });
}
