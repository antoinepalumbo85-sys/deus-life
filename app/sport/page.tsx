import { AppShell } from "@/components/AppShell";
import { fmtClock, getDashboard } from "@/lib/data";
import { goals } from "@/lib/config";
import { cached } from "@/lib/data";
import { fetchChess, type Chess } from "@/lib/chess";
import { ChessCard } from "@/components/ChessCard";
import { phases, planWeek, sessionFor, totalWeeks } from "@/lib/plan5k";

export const dynamic = "force-dynamic";
const DAYS = ["", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export default async function Sport() {
  const [d, chess] = await Promise.all([getDashboard(), cached<Chess | null>("chess", fetchChess)]);
  const { recordSecs, targetSecs, bonusSecs } = goals.fiveK;
  const startScale = 27 * 60;
  const progress = Math.max(0, Math.min(100, ((startScale - d.best5k) / (startScale - bonusSecs)) * 100));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const pw = planWeek(today);
  // Semaine affichée : la semaine en cours, ou la première si le plan n'a pas commencé.
  const ref = pw.started ? today : phases[0].start;
  const shown = planWeek(ref);
  const weekSessions = [1, 3, 7].map((wd) => sessionFor(ref, wd)).filter((x) => x !== null);
  const maxKm = Math.max(goals.weeklyKmTarget, ...d.weeks.map((w) => w.km));

  return (
    <AppShell>
      <header className="head">
        <div><h1>Sport</h1><p className="sub">Course à pied et padel · montre Suunto via Strava</p></div>
        <span className="chip light"><span className="dot" style={{ background: d.connections.strava ? "#2F9E5B" : "#B3261E" }} />{d.connections.strava ? "Strava connecté" : "Strava à connecter"}</span>
      </header>

      <div className="row">
        <section className="card dark f15">
          <div style={{ display: "flex", justifyContent: "space-between" }}><h2>Objectif 5 km</h2><span className="hint">septembre 2027</span></div>
          <div style={{ display: "flex", gap: 36, flexWrap: "wrap", marginTop: 18 }}>
            <div><p className="hint">Meilleur temps</p><strong className="big">{fmtClock(d.best5k)}</strong><p className="hint">{fmtClock(d.best5k / 5)}/km{d.best5k === recordSecs ? " · 25 nov. 2026" : ""}</p></div>
            <div><p className="hint" style={{ color: "var(--yellow)" }}>Cible</p><strong className="big" style={{ color: "var(--yellow)" }}>{fmtClock(targetSecs)}</strong><p className="hint">{fmtClock(targetSecs / 5)}/km · bonus {fmtClock(bonusSecs)}</p></div>
          </div>
          <div className="bar" style={{ marginTop: 28, height: 12 }}><div style={{ width: `${Math.max(progress, 3)}%`, background: "var(--coral)" }} /></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8 }} className="hint"><span>27:00</span><span>24:00</span><span style={{ color: "var(--yellow)" }}>22:00</span><span>20:00</span></div>
        </section>

        <section className="card f1">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <h2>{pw.started ? `Semaine ${shown.week} sur ${totalWeeks}` : "Le plan démarre le 21 déc."}</h2>
            <span className="hint">{shown.phase.name}</span>
          </div>
          <p className="hint" style={{ marginTop: 4, marginBottom: 14 }}>
            {shown.test ? "Semaine test : 5 km chrono dimanche." : shown.light ? "Semaine allégée : volume −30 %, on récupère." : shown.phase.focus}
          </p>
          <ol className="list">
            {weekSessions.map((s) => (
              <li key={s.wd} className={s.key ? "key" : ""} style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                <span><span style={{ fontWeight: 700, color: "var(--ink)" }}>{DAYS[s.wd]} {s.time}</span> · {s.label}</span>
                <span className="hint">{s.detail}</span>
              </li>
            ))}
          </ol>
          <p className="hint" style={{ marginTop: 12 }}>Vendredi : padel libre. Pas de fractionné le lendemain d'un padel intense.</p>
        </section>
      </div>

      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
          <h2>Plan 5 km · sub 22</h2>
          <span className="hint">{totalWeeks} semaines · 21 déc. 2026 → 4 juil. 2027 · 3 sorties par semaine</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginTop: 16 }}>
          {phases.map((p, i) => {
            const now = pw.started && !pw.finished && pw.phaseIndex === i;
            const done = pw.finished || (pw.started && pw.phaseIndex > i);
            return (
              <div key={p.name} style={{ padding: 18, borderRadius: 20, background: now ? "var(--ink)" : "var(--shell)", color: now ? "#fff" : undefined, opacity: done ? 0.6 : 1 }}>
                <p className="hint" style={{ color: now ? "var(--yellow)" : undefined }}>
                  {now ? `En cours · semaine ${pw.weekInPhase}/${p.weeks}` : done ? "Terminée" : `${p.weeks} semaines · dès le ${new Date(p.start + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`}
                </p>
                <strong style={{ display: "block", fontSize: 17, marginTop: 4 }}>{p.name}</strong>
                <p style={{ fontSize: 13, marginTop: 6, opacity: 0.8 }}>{p.focus}</p>
                <p style={{ fontSize: 13, marginTop: 10 }}>Test : <strong style={{ color: now ? "var(--yellow)" : "var(--coral)" }}>{p.goal}</strong> · {p.weeklyKm}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="row">
        <section className="card f15">
          <h2 style={{ marginBottom: 14 }}>Dernières séances</h2>
          {d.runs.length ? (
            <div role="list" style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14 }}>
              {d.runs.map((r) => (
                <div role="listitem" key={r.id} style={{ display: "grid", gridTemplateColumns: "80px minmax(0,1fr) 70px 70px", gap: 12, padding: "12px 16px", borderRadius: 16, background: "var(--shell)" }}>
                  <span style={{ color: "var(--muted)" }}>{new Date(r.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  <strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</strong>
                  <span>{r.distanceKm.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} km</span>
                  <span>{r.paceSecPerKm ? `${fmtClock(r.paceSecPerKm)}/km` : "–"}</span>
                </div>
              ))}
            </div>
          ) : <p className="empty">Tes séances apparaîtront ici une fois Strava connecté dans Réglages.</p>}
        </section>

        <section className="card sand f1">
          <h2>Volume par semaine</h2>
          <p className="hint">Kilomètres courus · cible {goals.weeklyKmTarget} km</p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 16, height: 170, marginTop: 16 }}>
            {d.weeks.map((w, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }}>
                <strong style={{ fontSize: 13 }}>{w.km.toLocaleString("fr-FR")}</strong>
                <div style={{ width: "100%", height: `${Math.max(4, (w.km / maxKm) * 120)}px`, borderRadius: 12, background: i === d.weeks.length - 1 ? "transparent" : "var(--ink)", border: i === d.weeks.length - 1 ? "2px dashed var(--ink)" : 0 }} />
                <span className="hint" style={{ fontSize: 12 }}>{w.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <ChessCard chess={chess.value} error={chess.error} />
    </AppShell>
  );
}
