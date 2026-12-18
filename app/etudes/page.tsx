import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { FocusTimer } from "@/components/FocusTimer";
import { GradeSimulator } from "@/components/GradeSimulator";
import { fmtAvg, getDashboard } from "@/lib/data";
import { goals, milestones } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Etudes() {
  const d = await getDashboard();
  const g = d.grades;
  const general = g?.general ?? null;
  const pct = general ? Math.min(100, (general / 20) * 100) : 0;

  return (
    <AppShell>
      <header className="head">
        <div><h1>Études</h1><p className="sub">Objectif : prépa ECG au lycée Pierre-de-Fermat, septembre 2027</p></div>
        <span className="chip light"><span className="dot" style={{ background: d.connections.ecoledirecte ? "#2F9E5B" : "#B3261E" }} />
          {d.connections.ecoledirecte ? "ÉcoleDirecte connecté" : <Link href="/reglages">Connecter ÉcoleDirecte</Link>}
        </span>
      </header>

      <div className="row">
        <section className="card dark f1">
          <h2>Moyenne · {g?.period ?? "semestre 1"}</h2>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 14 }}>
            <strong style={{ fontSize: 84, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1 }}>{fmtAvg(general)}</strong>
            <span className="hint">/ 20</span>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>Cible : rester à {goals.average} ou plus jusqu'à la fin du semestre</p>
          <div className="bar" style={{ marginTop: 22 }}><div style={{ width: `${pct}%`, background: "var(--yellow)" }} /></div>
          {g && !g.general && <p className="hint" style={{ marginTop: 10 }}>Moyenne calculée par l'app à partir de tes notes.</p>}
        </section>

        <section className="card f2">
          <h2 style={{ marginBottom: 16 }}>Mes matières</h2>
          {g?.subjects.length ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
              {g.subjects.map((s) => (
                <div key={s.code} className={`tile ${s.average !== null && s.average >= 18 ? "yellow" : ""}`}>
                  <p style={{ fontSize: 13, fontWeight: 600, textTransform: "capitalize" }}>{s.name.toLowerCase()}</p>
                  <strong style={{ fontSize: 34, fontWeight: 700 }}>{fmtAvg(s.average)}</strong>
                  <p style={{ fontSize: 12 }}>{s.count} note{s.count > 1 ? "s" : ""}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty">Tes matières apparaîtront ici dès que ÉcoleDirecte sera connecté.</p>
          )}
        </section>
      </div>

      {g?.details?.length ? <GradeSimulator details={g.details} /> : null}

      <div className="row">
        <section className="card sand f15">
          <h2 style={{ marginBottom: 20 }}>Route vers Fermat</h2>
          <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {milestones.map((m, i) => {
              const passed = m.date < d.today;
              const next = m.date === d.next.date;
              return (
                <li key={m.date} style={{ display: "flex", gap: 16, opacity: passed ? 0.5 : 1 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <span style={{ width: 18, height: 18, borderRadius: "50%", background: next ? "var(--coral)" : "var(--ink)", border: next ? "3px solid #fff" : 0 }} />
                    {i < milestones.length - 1 && <span style={{ width: 2, flex: 1, minHeight: 26, background: "var(--muted-sand)" }} />}
                  </div>
                  <div style={{ paddingBottom: 14 }}>
                    <p style={{ fontWeight: 700, fontSize: 15 }}>{new Date(m.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} · {m.label}</p>
                    <p className="hint">{m.note}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card dark f1">
          <h2 style={{ marginBottom: 16 }}>Mode focus</h2>
          <FocusTimer doneToday={d.log.focusBlocks ?? 0} />
        </section>
      </div>

      <div className="row">
        <section className="card f1">
          <h2 style={{ marginBottom: 14 }}>Devoirs et contrôles</h2>
          {d.homework.length ? (
            <ol className="list">
              {d.homework.map((h, i) => (
                <li key={i} className={h.isTest ? "key" : ""}>
                  <span className="t">{new Date(h.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  <span>{h.isTest ? "Contrôle · " : ""}{h.subject}</span>
                </li>
              ))}
            </ol>
          ) : <p className="empty">Rien à afficher pour l'instant.</p>}
        </section>
        <section className="card f1">
          <h2 style={{ marginBottom: 14 }}>Dernières notes</h2>
          {g?.latest.length ? (
            <ol className="list">
              {g.latest.map((n, i) => (
                <li key={i}><span className="t">{n.value}/{n.outOf}</span><span><strong style={{ textTransform: "capitalize" }}>{n.subject.toLowerCase()}</strong> · {n.title}</span></li>
              ))}
            </ol>
          ) : <p className="empty">Aucune note récupérée pour l'instant.</p>}
        </section>
      </div>
    </AppShell>
  );
}
