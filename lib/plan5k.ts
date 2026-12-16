// Plan 5 km sur mesure : 26:48 (25/11/2026) → sub 22:00, 3 sorties par semaine.
// Lundi footing, mercredi après-midi séance clé, dimanche sortie longue. Vendredi : padel libre.
// Une semaine allégée toutes les 4 semaines, un test 5 km à la fin de chaque phase.

export type Session = { wd: number; time: string; label: string; detail: string; key?: boolean };
export type Phase = {
  name: string;
  start: string; // lundi, AAAA-MM-JJ
  weeks: number;
  goal: string; // temps visé au test de fin de phase
  focus: string;
  weeklyKm: string;
  sessions: Session[];
};

export const PLAN_START = "2026-12-21";

export const phases: Phase[] = [
  {
    name: "Base",
    start: "2026-12-21",
    weeks: 6,
    goal: "25:30",
    focus: "Construire l'endurance et la régularité, sans se griller.",
    weeklyKm: "15 à 18 km",
    sessions: [
      { wd: 1, time: "17:15", label: "Footing facile 35 à 40 min", detail: "Allure 6:20 à 6:40/km, tu dois pouvoir parler." },
      { wd: 3, time: "15:00", label: "8 × 400 m", detail: "400 m à 4:55/km, 1 min 30 de récup en trottinant. 15 min d'échauffement avant.", key: true },
      { wd: 7, time: "09:30", label: "Sortie longue 7 à 9 km", detail: "Tout en facile, +1 km toutes les 2 semaines." },
    ],
  },
  {
    name: "Développement",
    start: "2027-02-01",
    weeks: 8,
    goal: "24:00",
    focus: "Monter la VMA et l'allure seuil.",
    weeklyKm: "18 à 22 km",
    sessions: [
      { wd: 1, time: "17:15", label: "Footing 40 min + 6 lignes droites", detail: "Footing à 6:15/km, puis 6 accélérations de 80 m." },
      { wd: 3, time: "15:00", label: "5 × 1000 m", detail: "Semaines impaires : 5 × 1000 m à 4:45/km, 2 min de récup. Paires : 10 × 400 m à 4:30/km.", key: true },
      { wd: 7, time: "09:30", label: "Sortie longue 9 à 10 km", detail: "Les 2 derniers km à 5:15/km." },
    ],
  },
  {
    name: "Spécifique",
    start: "2027-03-29",
    weeks: 8,
    goal: "23:00",
    focus: "Tenir l'allure course le plus longtemps possible.",
    weeklyKm: "20 à 25 km",
    sessions: [
      { wd: 1, time: "17:15", label: "Footing 40 min + 6 lignes droites", detail: "Allure facile, lignes droites relâchées." },
      { wd: 3, time: "15:00", label: "6 × 800 m ou tempo 20 min", detail: "Impaires : 6 × 800 m à 4:30/km, 2 min de récup. Paires : 20 min continues à 4:50/km.", key: true },
      { wd: 7, time: "09:30", label: "Sortie longue 10 à 11 km", detail: "Facile, 3 km à 5:00/km au milieu." },
    ],
  },
  {
    name: "Objectif sub 22",
    start: "2027-05-24",
    weeks: 6,
    goal: "22:00",
    focus: "Affûtage, vitesse et course test.",
    weeklyKm: "18 à 22 km",
    sessions: [
      { wd: 1, time: "17:15", label: "Footing 35 min + 6 lignes droites", detail: "Facile, garder de la fraîcheur." },
      { wd: 3, time: "15:00", label: "5 × 1000 m à 4:20/km", detail: "2 min de récup. Les 2 dernières semaines : 10 × 400 m à 4:05/km.", key: true },
      { wd: 7, time: "09:30", label: "Sortie longue 8 à 9 km", detail: "Dernière semaine : 5 km test à 4:24/km, soit 22:00." },
    ],
  },
];

const DAY = 864e5;
const dayNum = (iso: string) => Math.floor(Date.parse(iso + "T12:00:00Z") / DAY);

export type PlanWeek = {
  phase: Phase;
  phaseIndex: number;
  week: number; // semaine globale, à partir de 1
  weekInPhase: number;
  total: number;
  light: boolean;
  test: boolean;
  started: boolean;
  finished: boolean;
};

export const totalWeeks = phases.reduce((n, p) => n + p.weeks, 0);

export function planWeek(isoDate: string): PlanWeek {
  const offset = dayNum(isoDate) - dayNum(PLAN_START);
  const started = offset >= 0;
  let w = Math.max(0, Math.floor(offset / 7));
  const finished = w >= totalWeeks;
  if (finished) w = totalWeeks - 1;
  let acc = 0;
  for (let i = 0; i < phases.length; i++) {
    const p = phases[i];
    if (w < acc + p.weeks) {
      const weekInPhase = w - acc + 1;
      return {
        phase: p, phaseIndex: i, week: w + 1, weekInPhase, total: totalWeeks,
        light: (w + 1) % 4 === 0 && weekInPhase !== p.weeks,
        test: weekInPhase === p.weeks,
        started, finished,
      };
    }
    acc += p.weeks;
  }
  throw new Error("plan");
}

/** Séance prévue un jour donné (lundi = 1 … dimanche = 7). */
export function sessionFor(isoDate: string, wd: number) {
  const pw = planWeek(isoDate);
  if (!pw.started || pw.finished) return null;
  const s = pw.phase.sessions.find((x) => x.wd === wd);
  if (!s) return null;
  if (wd === 7 && pw.test) return { ...s, label: `Test 5 km (objectif ${pw.phase.goal})`, detail: "Échauffement 15 min, puis 5 km à fond régulier." };
  if (pw.light) return { ...s, label: `${s.label} (allégée −30 %)` };
  return s;
}
