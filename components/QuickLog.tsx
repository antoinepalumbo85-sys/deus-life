"use client";
import { useState } from "react";

type DayLog = { pushups?: number; mood?: number; energy?: number; reading?: boolean; stretch?: boolean; screens?: boolean; water?: number };

async function send(body: object): Promise<DayLog> {
  const r = await fetch("/api/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error();
  return r.json();
}

const TOGGLES = [
  { k: "reading", label: "Lecture", icon: "📖" },
  { k: "stretch", label: "Étirements", icon: "🧘" },
  { k: "screens", label: "Écrans off 22h", icon: "📵" },
] as const;

export function QuickLog({ initial, waterGoal = 8 }: { initial: DayLog; waterGoal?: number }) {
  const [log, setLog] = useState<DayLog>(initial);
  // Mise à jour immédiate à l'écran, puis synchronisation ; retour arrière si l'envoi échoue.
  const update = (patch: DayLog) => {
    const before = log;
    setLog({ ...log, ...patch });
    send(patch).then(setLog).catch(() => setLog(before));
  };
  const water = log.water ?? 0;
  const pushups = log.pushups ?? 0;
  const pushGoal = 150;
  const pct = Math.min(100, (pushups / pushGoal) * 100);

  const scale = (key: "mood" | "energy", label: string) => (
    <div className="scale">
      <span style={{ fontSize: 14, fontWeight: 600 }}>{label}</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} aria-label={`${label} ${n} sur 5`} aria-pressed={log[key] === n} onClick={() => update({ [key]: n })}
          style={{ background: log[key] === n ? "var(--ink)" : "var(--shell)", color: log[key] === n ? "var(--yellow)" : "var(--ink)" }}
        >{n}</button>
      ))}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="water">
        <button className="wbtn" aria-label="Retirer un verre" disabled={!water} onClick={() => update({ water: water - 1 })}>−</button>
        <div style={{ flex: 1, textAlign: "center" }}>
          <strong style={{ fontSize: 20 }}>💧 {water} / {waterGoal}</strong>
          <div className="glasses" aria-hidden="true">{Array.from({ length: waterGoal }, (_, i) => <i key={i} className={i < water ? "on" : ""} />)}</div>
        </div>
        <button className="wbtn plus" aria-label="Ajouter un verre d'eau" onClick={() => update({ water: water + 1 })}>+1</button>
      </div>
      <div className={`pushups ${pushups >= pushGoal ? "done" : ""}`}>
        <button className="wbtn" aria-label="Retirer 10 pompes" disabled={!pushups} onClick={() => update({ pushups: Math.max(0, pushups - 10) })}>−</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <strong style={{ fontSize: 20 }}>💪 {pushups} <span style={{ fontSize: 14, opacity: .6 }}>/ {pushGoal}</span></strong>
            <span style={{ fontSize: 12, fontWeight: 700, opacity: .7 }}>{pushups >= pushGoal ? "Objectif atteint 🔥" : `encore ${pushGoal - pushups}`}</span>
          </div>
          <div className="pbar"><div style={{ width: `${pct}%` }} /></div>
        </div>
        <button className="wbtn plus" aria-label="Ajouter 10 pompes" onClick={() => update({ pushups: pushups + 10 })}>+10</button>
      </div>
      <div className="toggles">
        {TOGGLES.map(({ k, label, icon }) => (
          <button key={k} className={`btn ${log[k] ? "yellow" : "ghost"}`} aria-pressed={Boolean(log[k])}
            onClick={() => update({ [k]: !log[k] })}>{log[k] ? "✓\u00a0" : `${icon}\u00a0`}{label}</button>
        ))}
      </div>
      {scale("mood", "Humeur")}
      {scale("energy", "Énergie")}
    </div>
  );
}
