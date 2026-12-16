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

export async function getNights(days = 28): Promise<Night[]> {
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
  return nights.slice(-days);
}
