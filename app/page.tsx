import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { QuickLog } from "@/components/QuickLog";
import { HabitRow } from "@/components/HabitRow";
import { fmtAvg, fmtClock, fmtDuration, getDashboard } from "@/lib/data";
import { goals } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Home() {
  const d = await getDashboard();
  const nowHM = d.now.toTimeString().slice(0, 5);
  const dateLabel = d.now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const sleep = d.sleep.lastNight?.sleepSecs;
  const sport = d.agenda.find((a) => a.kind === "sport");
  const maths = d.grades?.subjects.find((s) => /math/i.test(s.name));
  const hggsp = d.grades?.subjects.find((s) => /hggsp|géopol|geopol/i.test(s.name));

  return (
    <AppShell>
      <header className="head">
        <div>
          <h1>Salut Juan !</h1>
          <p className="sub" style={{ textTransform: "none" }}>
            {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)} · {d.next.label.toLowerCase()} dans {d.next.days} jours
          </p>
        </div>
        <span className="chip dark">Score {d.score}</span>
      </header>

      {d.errors.length > 0 && (
        <p className="err">Certaines données n'ont pas pu être mises à jour : {d.errors.join(" · ")}</p>
      )}

      <div className="row">
        <section className="card sand f2" style={{ overflow: "hidden" }}>
          <h2>Ma journée<br />en un coup d'œil</h2>
          <div className="bubbles">
            <div className="bub y" style={{ width: 240, height: 240, right: 40, top: 0 }}>
              <strong style={{ fontSize: 26 }}>{sleep ? fmtDuration(sleep) : "–"}</strong>
              <small>{sleep ? "de sommeil" : "sommeil : active le Raccourci"}</small>
            </div>
            <div className="bub c" style={{ width: 150, height: 150, right: 250, top: 110 }}>
              <strong style={{ fontSize: 18 }}>{sport ? sport.time : "Repos"}</strong>
              <small>{sport ? sport.label : "pas de séance"}</small>
            </div>
            <div className="bub k" style={{ width: 116, height: 116, right: 280, top: 0 }}>
              <strong style={{ fontSize: 18 }}>{d.log.focusBlocks ?? 0} / 2</strong>
              <small style={{ color: "#C9C3BB" }}>blocs focus</small>
            </div>
          </div>
        </section>

        <section className="card dark f13">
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
      </div>

      <div className="row">
        <section className="card f1">
          <h2 style={{ marginBottom: 16 }}>Aujourd'hui</h2>
          <ol className="list">
            {d.agenda.map((a, i) => (
              <li key={i} className={`${a.key ? "key" : ""} ${a.time < nowHM ? "past" : ""}`}>
                <span className="t">{a.time}</span><span>{a.label}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card f1" style={{ display: "flex", flexDirection: "column", gap: 16, justifyContent: "space-between" }}>
          <div><h2>Prochaine échéance</h2><p className="hint" style={{ marginTop: 4 }}>{d.next.label} · {d.next.note}</p></div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <strong style={{ fontSize: 64, fontWeight: 800, letterSpacing: "-0.04em" }}>{d.next.days}</strong>
            <span style={{ fontWeight: 600 }}>jours</span>
          </div>
          <Link href="/etudes" className="btn ghost" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>Voir la route vers Fermat</Link>
        </section>

        <section className="card f1">
          <h2 style={{ marginBottom: 14 }}>En 1 tap</h2>
          <QuickLog initial={d.log} />
        </section>
      </div>

      <div className="row">
        <section className="card f15">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2>Mes routines · 14 jours</h2>
            <Link href="/routines" style={{ fontWeight: 700, fontSize: 14 }}>Tout voir →</Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {d.habits.map((h) => <HabitRow key={h.name} h={h} />)}
          </div>
        </section>
        <section className="card f1">
          <h2 style={{ marginBottom: 14 }}>À faire</h2>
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
