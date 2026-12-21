import { AppShell } from "@/components/AppShell";
import { HabitRow } from "@/components/HabitRow";
import { fmtDuration, getDashboard } from "@/lib/data";
import { goals } from "@/lib/config";
import { SleepLog } from "@/components/SleepLog";
import { pendingBed } from "@/lib/sleep";

export const dynamic = "force-dynamic";

export default async function Routines() {
  const [d, pending] = await Promise.all([getDashboard(), pendingBed()]);
  const last = d.sleep.lastNight;
  const series = d.sleep.series;
  const maxH = 10;

  return (
    <AppShell>
      <header className="head">
        <div><h1>Routines</h1><p className="sub">Mêmes règles en semaine, le week-end et en vacances</p></div>
      </header>

      <div className="row">
        <section className="card dark f15">
          <h2>Fenêtre de sommeil</h2>
          <div style={{ display: "flex", gap: 36, flexWrap: "wrap", marginTop: 18 }}>
            <div><p className="hint">Dernière nuit</p><strong className="big">{last ? fmtDuration(last.sleepSecs) : "–"}</strong><p className="hint">{last ? `${last.bed} → ${last.wake}` : "pas encore de nuit enregistrée"}</p></div>
            <div><p className="hint">Moyenne 7 jours</p><strong className="big">{d.sleep.avg7 ? fmtDuration(d.sleep.avg7) : "–"}</strong></div>
            <div><p className="hint" style={{ color: "var(--yellow)" }}>Objectif</p><strong className="big" style={{ color: "var(--yellow)" }}>{goals.sleepTargetH} h</strong><p className="hint">{goals.bedtimeTarget} → {goals.wake}</p></div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120, marginTop: 24 }} aria-label="Heures de sommeil des 14 dernières nuits">
            {series.length ? series.map((n) => (
              <div key={n.date} title={`${n.date} : ${fmtDuration(n.sleepSecs)}`} style={{ flex: 1, height: `${(n.sleepSecs / 3600 / maxH) * 100}%`, borderRadius: 8, background: n.sleepSecs >= goals.sleepTargetH * 3600 ? "var(--yellow)" : "#3A3A3D" }} />
            )) : <p className="empty" style={{ width: "100%" }}>Tes nuits s'afficheront ici : boutons ci-dessous, ou Raccourci (Réglages).</p>}
          </div>
          <SleepLog pendingSince={pending} today={d.today} />
          <p style={{ fontSize: 14, marginTop: 18, color: "#E7E1D8" }}>Plan : avancer le coucher de 15 min toutes les 2 semaines, de {goals.bedtimeNow} jusqu'à {goals.bedtimeTarget}.</p>
        </section>

        <section className="card f1">
          <h2 style={{ marginBottom: 14 }}>Repères du jour</h2>
          <ol className="list">
            <li><span className="t">{goals.wake}</span>Réveil, lumière et eau</li>
            <li><span className="t">{goals.screensOff}</span>Coupure des écrans</li>
            <li className="key"><span className="t">{goals.bedtimeNow}</span>Coucher</li>
          </ol>
        </section>
      </div>

      <section className="card">
        <h2 style={{ marginBottom: 14 }}>Mes habitudes · 14 jours</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {d.habits.map((h) => <HabitRow key={h.name} h={h} showHow />)}
        </div>
      </section>
    </AppShell>
  );
}
