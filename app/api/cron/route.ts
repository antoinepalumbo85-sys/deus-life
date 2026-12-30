import { NextResponse } from "next/server";
import { fetchGrades, fetchHomework, isConnected } from "@/lib/ecoledirecte";
import { sessionFor } from "@/lib/plan5k";
import { trainingPlan } from "@/lib/config";
import { sendAll, subscriptionCount } from "@/lib/push";
import { readJson, writeJson } from "@/lib/store";
import { dueTotal, type MemoState } from "@/lib/memo";

// Appelé toutes les 5 min par GitHub Actions. Sans danger s'il est appelé par quelqu'un d'autre :
// il n'envoie que les rappels dus, une seule fois chacun.
export const dynamic = "force-dynamic";

type State = { lastRun?: number; sent: Record<string, string>; grades?: string[]; gradesAt?: number };

const parts = () => {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday) + 1;
  return { date: `${p.year}-${p.month}-${p.day}`, mins: Number(p.hour) * 60 + Number(p.minute), wd };
};
const hm = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

async function run() {
  const st: State = (await readJson<State>("push-state")) ?? { sent: {} };
  if (st.lastRun && Date.now() - st.lastRun < 2 * 60 * 1000) return { skipped: "trop tôt" };
  st.lastRun = Date.now();
  // On ne garde que les envois des 3 derniers jours.
  const { date, mins, wd } = parts();
  for (const [k, d] of Object.entries(st.sent)) if (d < date && Date.parse(date) - Date.parse(d) > 3 * 864e5) delete st.sent[k];

  if (!(await subscriptionCount())) {
    await writeJson("push-state", st);
    return { skipped: "aucun appareil abonné" };
  }

  const out: string[] = [];
  // Rappel envoyé une fois, dans la fenêtre [début, fin[ (minutes depuis minuit, heure de Paris).
  const once = async (id: string, from: number, to: number, title: string, body: string, url: string) => {
    const key = `${date}:${id}`;
    if (mins < from || mins >= to || st.sent[key]) return;
    await sendAll(title, body, url);
    st.sent[key] = date;
    out.push(id);
  };

  await once("ecrans", hm("22:00"), hm("22:30"), "22:00 · Coupe les écrans 📵", "Dernière ligne droite avant le coucher.", "/routines");
  await once("lit", hm("22:30"), hm("23:00"), "22:30 · Au lit 🌙", "Objectif 8 h de sommeil, réveil à 6:15.", "/routines");

  const s = sessionFor(date, wd) ?? trainingPlan[wd];
  if (s) {
    const t = hm(s.time);
    await once("seance", t - 45, t, `Séance à ${s.time} 🏃`, s.label, "/competences/course");
  }

  if (await isConnected()) {
    // Nouvelles notes : vérifiées toutes les 30 min environ.
    if (!st.gradesAt || Date.now() - st.gradesAt > 25 * 60 * 1000) {
      st.gradesAt = Date.now();
      try {
        const g = await fetchGrades();
        const all = g.all ?? [];
        if (st.grades) {
          const seen = new Set(st.grades);
          const fresh = all.filter((n) => !seen.has(n.key));
          for (const n of fresh.slice(0, 3)) {
            await sendAll(`Nouvelle note en ${n.subject}`, `${n.value}/${n.outOf}${g.general !== null ? ` · moyenne ${g.general.toLocaleString("fr-FR")}` : ""}`, "/scolarite");
            out.push("note");
          }
        }
        st.grades = all.map((n) => n.key); // premier passage : on mémorise sans notifier
      } catch {}
    }
    // Devoirs pour demain pas encore faits : rappel à 18:00.
    if (mins >= hm("18:00") && mins < hm("18:30") && !st.sent[`${date}:devoirs`]) {
      try {
        const tomorrow = new Date(Date.parse(date + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
        const todo = (await fetchHomework()).filter((h) => h.date === tomorrow && !h.done);
        if (todo.length) {
          const tests = todo.filter((h) => h.isTest).length;
          const subjects = [...new Set(todo.map((h) => h.subject))].join(", ");
          await sendAll(`${todo.length} devoir${todo.length > 1 ? "s" : ""} pour demain${tests ? ` dont ${tests} contrôle${tests > 1 ? "s" : ""}` : ""}`, subjects, "/scolarite/devoirs");
          out.push("devoirs");
        }
        st.sent[`${date}:devoirs`] = date;
      } catch {}
    }
  }

  // Mémo : rappel à 18:30 s'il reste des cartes à étudier aujourd'hui.
  if (mins >= hm("18:30") && mins < hm("19:00") && !st.sent[`${date}:memo`]) {
    const due = dueTotal(await readJson<MemoState>("memo"));
    if (due.total > 0) {
      const parts2 = [due.review && `${due.review} à revoir`, due.fresh && `${due.fresh} nouvelle${due.fresh > 1 ? "s" : ""}`].filter(Boolean).join(" · ");
      await once("memo", hm("18:30"), hm("19:00"), `Mémo · ${due.total} carte${due.total > 1 ? "s" : ""} aujourd'hui 🧠`, parts2, "/scolarite/memo");
    } else st.sent[`${date}:memo`] = date;
  }

  await writeJson("push-state", st);
  return { sent: out };
}

export async function GET() {
  return NextResponse.json(await run());
}
export const POST = GET;
