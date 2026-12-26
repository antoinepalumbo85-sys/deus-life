import "server-only";
import { readJson, writeJson } from "./store";
import { fetchGrades, fetchHomework, isConnected, type Grades, type Homework } from "./ecoledirecte";
import { fetchActivities, stravaConnected, type Activity } from "./strava";
import { getNights, type Night } from "./sleep";
import { PUSHUPS_GOAL, WATER_GOAL, getLog, today, type Log } from "./log";
import { agendaFor, goals, holidayOn, milestones } from "./config";

const TTL_MS = 30 * 60 * 1000;

type Cached<T> = { at: number; value: T };

export async function cached<T>(key: string, load: () => Promise<T>): Promise<{ value: T | null; error?: string }> {
  const hit = await readJson<Cached<T>>(`cache-${key}`);
  if (hit && Date.now() - hit.at < TTL_MS) return { value: hit.value };
  try {
    const value = await load();
    await writeJson(`cache-${key}`, { at: Date.now(), value });
    return { value };
  } catch (e) {
    // En cas d'erreur, on garde la dernière valeur connue.
    return { value: hit?.value ?? null, error: (e as Error).message };
  }
}

/** Date et heure à Paris, sous forme de Date « locale ». */
export function parisNow() {
  const s = new Date().toLocaleString("en-US", { timeZone: "Europe/Paris" });
  return new Date(s);
}

export const fmtDuration = (secs: number) => {
  const h = Math.floor(secs / 3600);
  const m = Math.round((secs % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
};
export const fmtClock = (secs: number) =>
  `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, "0")}`;
export const fmtAvg = (n: number | null | undefined) =>
  n === null || n === undefined ? "–" : n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

export async function getDashboard() {
  const edOn = await isConnected();
  const stravaOn = await stravaConnected();

  const [grades, homework, nights, activities, log] = await Promise.all([
    edOn ? cached<Grades>("grades-v3", fetchGrades) : Promise.resolve({ value: null as Grades | null, error: undefined as string | undefined }),
    edOn ? cached<Homework[]>("homework", fetchHomework) : Promise.resolve({ value: null as Homework[] | null, error: undefined as string | undefined }),
    getNights(28),
    stravaOn ? cached<Activity[]>("activities", () => fetchActivities(60)) : Promise.resolve({ value: null as Activity[] | null, error: undefined as string | undefined }),
    getLog(),
  ]);

  const now = parisNow();
  const d = today();

  // Sommeil
  const w = nights;
  const lastNight = w.at(-1) ?? null;
  const week = w.slice(-7);
  const sleepAvg = week.length ? week.reduce((a, x) => a + x.sleepSecs, 0) / week.length : null;

  // Course
  const acts = activities.value ?? [];
  const runs = acts.filter((a) => /run/i.test(a.type));
  const weeks = weeklyKm(runs, now);
  const fiveKFromRuns = runs
    .filter((r) => r.distanceKm >= 4.95 && r.distanceKm <= 5.3 && r.paceSecPerKm)
    .map((r) => (r.paceSecPerKm as number) * 5);
  const best5k = Math.min(goals.fiveK.recordSecs, ...fiveKFromRuns);

  // Routines (14 derniers jours)
  const habits = habitStats(log, w, now);

  // Score du jour : sommeil 40 %, routines 30 %, sport de la semaine 30 %.
  const sleepPart = lastNight?.sleepSecs ? Math.min(1, lastNight.sleepSecs / (goals.sleepTargetH * 3600)) : 0.7;
  const routinePart = habits.length ? habits.reduce((a, h) => a + h.done / h.total, 0) / habits.length : 0.5;
  const runsThisWeek = weeks.at(-1)?.runs ?? 0;
  const sportPart = Math.min(1, runsThisWeek / goals.runsPerWeek);
  const score = Math.round(100 * (0.4 * sleepPart + 0.3 * routinePart + 0.3 * sportPart));

  const next = milestones.find((m) => m.date >= d) ?? milestones.at(-1)!;
  const daysToNext = Math.ceil((Date.parse(next.date) - Date.parse(d)) / 864e5);

  return {
    now,
    today: d,
    connections: { ecoledirecte: edOn, strava: stravaOn },
    errors: [grades.error, homework.error, activities.error].filter(Boolean) as string[],
    grades: grades.value,
    homework: (homework.value ?? []).filter((h) => h.date >= d && !h.done).slice(0, 6),
    sleep: { lastNight: lastNight ?? null, avg7: sleepAvg, series: w.slice(-14) },
    runs: runs.slice(0, 8),
    weeks,
    best5k,
    habits,
    log: log[d] ?? {},
    score,
    agenda: agendaFor(now),
    agendaTomorrow: agendaFor(new Date(now.getTime() + 864e5)),
    holiday: holidayOn(d),
    next: { ...next, days: daysToNext },
  };
}

function mondayOf(date: Date) {
  const x = new Date(date);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function weeklyKm(runs: Activity[], now: Date) {
  const out: { label: string; km: number; runs: number }[] = [];
  const thisMonday = mondayOf(now);
  for (let i = 3; i >= 0; i--) {
    const start = new Date(thisMonday.getTime() - i * 7 * 864e5);
    const end = new Date(start.getTime() + 7 * 864e5);
    const inWeek = runs.filter((r) => {
      const t = new Date(r.date + "T12:00:00");
      return t >= start && t < end;
    });
    out.push({
      label: start.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
      km: Math.round(inWeek.reduce((a, r) => a + r.distanceKm, 0) * 10) / 10,
      runs: inWeek.length,
    });
  }
  return out;
}

function habitStats(log: Log, nights: Night[], now: Date) {
  const days: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const x = new Date(now.getTime() - i * 864e5);
    days.push(new Intl.DateTimeFormat("en-CA").format(x));
  }
  const flag = (k: "reading" | "stretch" | "screens") => days.map((d) => Boolean(log[d]?.[k]));
  const water = days.map((k) => (log[k]?.water ?? 0) >= WATER_GOAL);
  const sleepOk = days.map((k) => {
    const s = nights.find((x) => x.date === k)?.sleepSecs;
    return s ? s >= 7.5 * 3600 : false;
  });
  const mk = (name: string, how: string, marks: boolean[]) => ({
    name,
    how,
    marks,
    done: marks.filter(Boolean).length,
    total: marks.length,
  });
  return [
    mk("Lecture", "1 tap sur l'accueil", flag("reading")),
    mk("Étirements", "1 tap sur l'accueil", flag("stretch")),
    mk("Écrans coupés à 22h", "1 tap sur l'accueil", flag("screens")),
    mk(`Pompes · ${PUSHUPS_GOAL}`, "+10 sur l'accueil", days.map((k) => (log[k]?.pushups ?? 0) >= PUSHUPS_GOAL)),
    mk(`Hydratation · ${WATER_GOAL} verres`, "+1 verre sur l'accueil", water),
    mk("Dormir 7 h 30 ou plus", "Boutons sommeil ou Raccourci", sleepOk),
  ];
}
