import "server-only";
import { readJson, writeJson } from "./store";

// Sommeil : un Raccourci iPhone appelle /api/sleep quand le mode Sommeil
// s'active ("bed") et quand il se désactive ("wake").

type Event = { type: "bed" | "wake"; at: string };
export type Night = { date: string; bed: string; wake: string; sleepSecs: number };

const KEY = "sleep-events";

export async function addSleepEvent(type: Event["type"], at = new Date()) {
  const events = (await readJson<Event[]>(KEY)) ?? [];
  events.push({ type, at: at.toISOString() });
  await writeJson(KEY, events.slice(-400));
}

const paris = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", ...opts }).format(new Date(iso));

// Nuits saisies à la main (clé = date du réveil), prioritaires sur les événements.
type Manual = Record<string, { bed: string; wake: string }>;
const MANUAL = "sleep-manual";

export async function setManualNight(date: string, bed: string, wake: string) {
  const m = (await readJson<Manual>(MANUAL)) ?? {};
  m[date] = { bed, wake };
  await writeJson(MANUAL, m);
}

export async function deleteManualNight(date: string) {
  const m = (await readJson<Manual>(MANUAL)) ?? {};
  delete m[date];
  await writeJson(MANUAL, m);
}

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Vrai si un coucher a été enregistré sans lever depuis (moins de 16 h). */
export async function pendingBed() {
  const events = ((await readJson<Event[]>(KEY)) ?? []).sort((a, b) => a.at.localeCompare(b.at));
  const last = events.at(-1);
  if (!last || last.type !== "bed" || Date.now() - Date.parse(last.at) > 16 * 3600 * 1000) return null;
  return paris(last.at, { hour: "2-digit", minute: "2-digit" });
}

// Jeton du Raccourci : variable SHORTCUT_TOKEN si présente, sinon créé par l'app.
export async function shortcutToken() {
  if (process.env.SHORTCUT_TOKEN) return process.env.SHORTCUT_TOKEN;
  let t = await readJson<string>("shortcut-token");
  if (!t) {
    t = crypto.randomUUID().replace(/-/g, "");
    await writeJson("shortcut-token", t);
  }
  return t;
}

export async function getNights(days = 28): Promise<Night[]> {
  const fromEvents = await nightsFromEvents();
  const manual = (await readJson<Manual>(MANUAL)) ?? {};
  const byDate = new Map(fromEvents.map((n) => [n.date, n]));
  for (const [date, m] of Object.entries(manual)) {
    let secs = (mins(m.wake) - mins(m.bed)) * 60;
    if (secs <= 0) secs += 24 * 3600;
    byDate.set(date, { date, bed: m.bed, wake: m.wake, sleepSecs: secs });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-days);
}

async function nightsFromEvents(): Promise<Night[]> {
  const events = ((await readJson<Event[]>(KEY)) ?? []).sort((a, b) => a.at.localeCompare(b.at));
  const nights: Night[] = [];
  let bed: Event | null = null;
  for (const e of events) {
    if (e.type === "bed") bed = e;
    else if (bed) {
      const secs = (Date.parse(e.at) - Date.parse(bed.at)) / 1000;
      if (secs > 2 * 3600 && secs < 14 * 3600) {
        nights.push({
          date: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(e.at)),
          bed: paris(bed.at, { hour: "2-digit", minute: "2-digit" }),
          wake: paris(e.at, { hour: "2-digit", minute: "2-digit" }),
          sleepSecs: secs,
        });
      }
      bed = null;
    }
  }
  return nights;
}
