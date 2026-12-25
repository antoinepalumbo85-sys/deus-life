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
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const t = new Date(Date.parse(d.today + "T12:00:00Z") - (13 - i) * 864e5).toISOString().slice(0, 10);
    return { date: t, night: series.find((n) => n.date === t) ?? null };
  });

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
          <div className="sleepbars" aria-label="Heures de sommeil des 14 dernières nuits">
            <div className="goal" style={{ bottom: `${(goals.sleepTargetH / maxH) * 100}%` }}><span>{goals.sleepTargetH} h</span></div>
            {last14.map(({ date, night }, i) => (
              <div key={date} className={`b ${night ? "" : "none"}`} title={night ? `${date} : ${fmtDuration(night.sleepSecs)}` : `${date} : pas de donnée`}
                style={{ height: night ? `${Math.min(100, (night.sleepSecs / 3600 / maxH) * 100)}%` : undefined, background: night && night.sleepSecs >= goals.sleepTargetH * 3600 ? "var(--yellow)" : "#5A5A5E", animationDelay: `${i * 30}ms` }} />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 6 }} className="hint"><span>il y a 14 jours</span><span>cette nuit</span></div>
          <SleepLog pendingSince={pending} today={d.today} />
          <p style={{ fontSize: 14, marginTop: 18, color: "#E7E1D8" }}>Plan : avancer le coucher de 15 min toutes les 2 semaines, de {goals.bedtimeNow} jusqu'à {goals.bedtimeTarget}.</p>
        </section>

        <section className="card f1" style={{ alignSelf: "flex-start" }}>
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
