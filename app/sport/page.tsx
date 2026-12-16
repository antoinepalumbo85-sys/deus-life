import { AppShell } from "@/components/AppShell";
import { fmtClock, getDashboard } from "@/lib/data";
import { goals, trainingPlan } from "@/lib/config";

export const dynamic = "force-dynamic";
const DAYS = ["", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export default async function Sport() {
  const d = await getDashboard();
  const { recordSecs, targetSecs, bonusSecs } = goals.fiveK;
  const startScale = 27 * 60;
  const progress = Math.max(0, Math.min(100, ((startScale - d.best5k) / (startScale - bonusSecs)) * 100));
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
          <h2 style={{ marginBottom: 14 }}>Plan de la semaine</h2>
          <ol className="list">
            {Object.entries(trainingPlan).map(([wd, s]) => (
              <li key={wd} className={s.key ? "key" : ""}><span className="t" style={{ fontWeight: 700, color: "var(--ink)" }}>{DAYS[Number(wd)]}</span><span>{s.label} · {s.time}</span></li>
            ))}
          </ol>
          <p className="hint" style={{ marginTop: 12 }}>Pas de fractionné le lendemain d'un padel intense.</p>
        </section>
      </div>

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
    </AppShell>
  );
}
