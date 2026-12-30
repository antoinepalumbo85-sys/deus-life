import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { QuickLog } from "@/components/QuickLog";
import { HabitRow } from "@/components/HabitRow";
import { fmtAvg, fmtClock, fmtDuration, getDashboard } from "@/lib/data";
import { goals, holidayOn, isoDate } from "@/lib/config";
import { DayTimeline } from "@/components/DayTimeline";
import { readJson } from "@/lib/store";
import { dueTotal, type MemoState } from "@/lib/memo";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [d, memoState] = await Promise.all([getDashboard(), readJson<MemoState>("memo").catch(() => null)]);
  const memo = dueTotal(memoState);
  const dateLabel = d.now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const sleep = d.sleep.lastNight?.sleepSecs;
  const sport = d.agenda.find((a) => a.kind === "sport");
  const maths = d.grades?.subjects.find((s) => /math/i.test(s.name));
  const hggsp = d.grades?.subjects.find((s) => /hggsp|géopol|geopol/i.test(s.name));

  return (
    <AppShell>
      <header className="head">
        <div>
          <h1>Salut Antoine !</h1>
          <p className="sub" style={{ textTransform: "none" }}>
            {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)} · {d.next.label.toLowerCase()} dans {d.next.days} jours
          </p>
        </div>
        <span className="chip dark">Score {d.score}</span>
      </header>

      {d.errors.length > 0 && (
        <p className="err">Certaines données n'ont pas pu être mises à jour : {d.errors.join(" · ")}</p>
      )}

      <div className="home">
        <section className="card sand a-bub" style={{ overflow: "hidden" }}>
          <h2>Ma journée<br />en un coup d'œil</h2>
          <div className="bubbles">
            <div className="bub y b1">
              <strong style={{ fontSize: 26 }}>{sleep ? fmtDuration(sleep) : "–"}</strong>
              <small>{sleep ? "de sommeil" : "sommeil : active le Raccourci"}</small>
            </div>
            <div className="bub c b2">
              <strong style={{ fontSize: 18 }}>{sport ? sport.time : "Repos"}</strong>
              <small>{sport ? sport.label : "pas de séance"}</small>
            </div>
            <div className="bub k b3">
              <strong style={{ fontSize: 18 }}>{d.log.focusBlocks ?? 0} / 2</strong>
              <small style={{ color: "#C9C3BB" }}>blocs focus</small>
            </div>
          </div>
        </section>

        <section className="card dark a-over" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <h2 style={{ marginBottom: 20 }}>Vue d'ensemble</h2>
          <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div><strong className="big">{fmtAvg(d.grades?.general ?? goals.average)}</strong><p className="hint">moyenne {d.grades ? "générale" : "(à connecter)"}</p></div>
            <div><strong className="big">{fmtClock(d.best5k)}</strong><p className="hint">meilleur 5 km · cible {fmtClock(goals.fiveK.targetSecs)}</p></div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
            <div className="tile dark2" style={{ flex: 1, textAlign: "center" }}><strong style={{ fontSize: 24 }}>{fmtAvg(maths?.average)}</strong><p className="hint">Maths</p></div>
            <div className="tile dark2" style={{ flex: 1, textAlign: "center" }}><strong style={{ fontSize: 24 }}>{fmtAvg(hggsp?.average)}</strong><p className="hint">HGGSP</p></div>
            <div className="tile yellow" style={{ flex: 1, textAlign: "center" }}><strong style={{ fontSize: 24 }}>{d.weeks.at(-1)?.runs ?? 0}/{goals.runsPerWeek}</strong><p style={{ fontSize: 12 }}>sorties cette sem.</p></div>
          </div>
        </section>
        <DayTimeline className="a-plan" days={[
          { label: "Aujourd'hui", items: d.agenda, holiday: d.holiday },
          { label: "Demain", items: d.agendaTomorrow, holiday: holidayOn(isoDate(new Date(d.now.getTime() + 864e5))) },
        ]} />

        <section className="card a-ech" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2>Prochaine échéance</h2>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <strong style={{ fontSize: 64, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>{d.next.days}</strong>
            <span style={{ fontWeight: 700 }}>jours</span>
          </div>
          <p className="hint">{d.next.label} · {d.next.note}</p>
          <Link href="/scolarite" className="btn ghost" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>Voir la route vers Fermat</Link>
        </section>

        <section className="card a-hab">
          <h2 style={{ marginBottom: 14 }}>Mes habitudes du jour</h2>
          <QuickLog initial={d.log} />
        </section>
        <section className="card a-rout">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2>Mes routines · 14 jours</h2>
            <Link href="/routines" style={{ fontWeight: 700, fontSize: 14 }}>Tout voir →</Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {d.habits.map((h) => <HabitRow key={h.name} h={h} />)}
          </div>
        </section>
        <section className="card a-todo">
          <h2 style={{ marginBottom: 14 }}>À faire</h2>
          <Link href="/scolarite/memo" className={`memo-nudge${memo.total ? "" : " done"}`}>
            <span className="ic">{memo.total ? "🧠" : "✓"}</span>
            <div>
              <strong>{memo.total ? `${memo.total} carte${memo.total > 1 ? "s" : ""} Mémo aujourd'hui` : memo.cards ? "Mémo : tout est révisé" : "Mémo : crée tes cartes"}</strong>
              <small>{memo.total ? [memo.review && `${memo.review} à revoir`, memo.fresh && `${memo.fresh} nouvelle${memo.fresh > 1 ? "s" : ""}`].filter(Boolean).join(" · ") : memo.cards ? "Reviens demain pour la suite" : "Révisions façon Anki, sur PC et téléphone"}</small>
            </div>
            {memo.total > 0 && <span className="go">Réviser</span>}
          </Link>
          {d.homework.length ? (
            <ol className="list">
              {d.homework.slice(0, 4).map((h, i) => (
                <li key={i} className={h.isTest ? "key" : ""}>
                  <span className="t">{new Date(h.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  <span>{h.isTest ? "Contrôle · " : ""}{h.subject}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty">{d.connections.ecoledirecte ? "Rien à rendre pour l'instant." : "Connecte ÉcoleDirecte dans Réglages pour voir tes devoirs."}</p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
