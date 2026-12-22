import { sessionFor } from "./plan5k";
// Réglages personnels d'Antoine, tirés du cadrage du projet (décembre 2026).

export const goals = {
  fiveK: { recordSecs: 26 * 60 + 48, recordDate: "2026-11-25", targetSecs: 22 * 60, bonusSecs: 20 * 60 },
  wake: "06:15",
  bedtimeNow: "22:45",
  bedtimeTarget: "22:15",
  screensOff: "22:00",
  sleepTargetH: 8,
  runsPerWeek: 3,
  weeklyKmTarget: 18,
  average: 16,
};

export const milestones = [
  { date: "2027-01-15", label: "Fin du semestre 1", note: "Le seul bulletin de Terminale vu par Parcoursup" },
  { date: "2027-01-18", label: "Ouverture des vœux Parcoursup", note: "Jusqu'au 11 mars : ajouter la prépa ECG de Fermat" },
  { date: "2027-04-01", label: "Dossier complet", note: "Projet motivé et vœux confirmés" },
  { date: "2027-06-01", label: "Premières réponses", note: "Rentrée en prépa en septembre" },
];

export type Slot = { start: string; end: string; label: string };

// Emploi du temps relevé sur ÉcoleDirecte : deux semaines qui alternent.
// Semaine « impaire » = type de la semaine du 16 nov. 2026, « paire » = type du 23 nov.
const odd: Record<number, Slot[]> = {
  1: [{ start: "08:00", end: "10:00", label: "Anglais" }, { start: "10:00", end: "12:00", label: "EPS" }, { start: "13:00", end: "14:45", label: "HGGSP" }, { start: "14:45", end: "16:30", label: "Maths" }],
  2: [{ start: "08:00", end: "10:00", label: "HGGSP" }, { start: "10:00", end: "12:00", label: "Histoire-géo" }, { start: "14:00", end: "15:45", label: "Philosophie" }, { start: "16:00", end: "17:45", label: "Maths expertes" }],
  3: [{ start: "08:00", end: "10:00", label: "Spé maths" }, { start: "10:00", end: "11:00", label: "Ens. scientifique" }],
  4: [{ start: "08:00", end: "10:00", label: "Philosophie" }, { start: "10:00", end: "11:00", label: "Espagnol" }, { start: "13:00", end: "14:00", label: "Anglais" }, { start: "14:00", end: "15:00", label: "Histoire" }, { start: "15:00", end: "16:00", label: "Espagnol" }, { start: "16:00", end: "17:00", label: "Ens. scientifique" }],
  5: [{ start: "08:00", end: "09:00", label: "Maths" }, { start: "10:00", end: "12:00", label: "Spé maths" }, { start: "14:00", end: "16:00", label: "HGGSP" }],
};
const even: Record<number, Slot[]> = {
  ...odd,
  1: [{ start: "09:00", end: "10:00", label: "Anglais" }, { start: "10:00", end: "12:00", label: "EPS" }, { start: "13:00", end: "14:45", label: "HGGSP" }, { start: "14:45", end: "16:30", label: "Spé maths" }],
  3: [{ start: "08:00", end: "10:00", label: "Spé maths" }, { start: "10:00", end: "11:00", label: "Ens. scientifique" }, { start: "11:00", end: "12:00", label: "Ens. scientifique" }],
  4: [{ start: "08:00", end: "10:00", label: "Philosophie" }, { start: "10:00", end: "11:00", label: "Espagnol" }, { start: "14:00", end: "15:00", label: "Histoire" }, { start: "16:00", end: "17:00", label: "Ens. scientifique" }],
  5: [{ start: "08:00", end: "09:00", label: "Maths" }, { start: "09:00", end: "10:00", label: "Espagnol" }, { start: "10:00", end: "12:00", label: "Spé maths" }, { start: "14:00", end: "16:00", label: "HGGSP" }],
};

// Plan sport type (lundi = 1 … dimanche = 7).
export const trainingPlan: Record<number, { time: string; label: string; key?: boolean }> = {
  1: { time: "17:15", label: "Footing facile 35 à 40 min" },
  3: { time: "15:00", label: "Fractionné 8 × 400 m", key: true },
  5: { time: "17:00", label: "Padel ou footing" },
  7: { time: "09:30", label: "Sortie longue 7 à 9 km" },
};

export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const n = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - n);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y.getTime()) / 864e5 + 1) / 7);
}

// Vacances scolaires (académie de Toulouse, zone C). Pas de cours affichés pendant ces dates.
export const holidays = [
  { start: "2026-12-19", end: "2027-01-03", label: "Vacances de Noël", back: "2027-01-04" },
];

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function holidayOn(iso: string) {
  return holidays.find((h) => h.start <= iso && iso <= h.end) ?? null;
}

/** Cours d'un jour donné (vide le week-end et pendant les vacances). */
export function classesOn(d: Date): Slot[] {
  if (holidayOn(isoDate(d))) return [];
  const wd = d.getDay() || 7;
  return (isoWeek(d) % 2 ? odd : even)[wd] ?? [];
}

/** Emploi du temps de la semaine qui contient `d` (lundi = 1 … vendredi = 5). */
export function weekTimetable(d: Date): Record<number, Slot[]> {
  return isoWeek(d) % 2 ? odd : even;
}

export type AgendaItem = {
  time: string;
  end?: string; // absent = repère ponctuel (lever, coucher…)
  label: string;
  kind: "routine" | "cours" | "sport" | "travail";
  key?: boolean;
  detail?: string;
};

const addMin = (t: string, m: number) => {
  const x = Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) + m;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
};

export function agendaFor(d: Date): AgendaItem[] {
  const wd = d.getDay() || 7;
  const iso = isoDate(d);
  const off = wd >= 6 || Boolean(holidayOn(iso));
  const items: AgendaItem[] = [{ time: goals.wake, label: "Lever", kind: "routine" }];
  const school = classesOn(d);
  for (const s of school) items.push({ time: s.start, end: s.end, label: s.label, kind: "cours" });

  const sport = sessionFor(iso, wd) ?? trainingPlan[wd];
  if (sport) {
    const long = /longue|test/i.test(sport.label) || sport.key;
    items.push({ time: sport.time, end: addMin(sport.time, long ? 75 : 50), label: sport.label, kind: "sport", key: sport.key, detail: "detail" in sport ? (sport as { detail?: string }).detail : undefined });
  }

  // 2 blocs focus de 45 min : le soir en semaine, le matin le week-end et en vacances.
  const lastClass = school.at(-1)?.end ?? "12:00";
  const f1 = off ? "09:30" : lastClass > "17:00" ? "18:30" : "17:30";
  let first = f1;
  if (!off && sport && sport.time >= "17:00" && sport.time < "19:30") first = addMin(sport.time, 75);
  const f2 = addMin(first, 55);
  items.push({ time: first, end: addMin(first, 45), label: off ? "Révisions · bloc 1" : "Bloc focus 1", kind: "travail" });
  items.push({ time: f2, end: addMin(f2, 45), label: off ? "Révisions · bloc 2" : "Bloc focus 2", kind: "travail" });

  items.push({ time: goals.screensOff, label: "Coupure des écrans", kind: "routine" });
  items.push({ time: goals.bedtimeNow, label: "Coucher", kind: "routine" });
  return items.sort((a, b) => a.time.localeCompare(b.time));
}
