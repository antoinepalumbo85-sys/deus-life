"use client";
import { useState } from "react";

type DayLog = { mood?: number; energy?: number; reading?: boolean; stretch?: boolean; screens?: boolean; water?: number };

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

  const scale = (key: "mood" | "energy", label: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <span style={{ fontSize: 14, fontWeight: 600, width: 64 }}>{label}</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} aria-label={`${label} ${n} sur 5`} aria-pressed={log[key] === n} onClick={() => update({ [key]: n })}
          style={{ width: 40, height: 40, borderRadius: "50%", border: 0, fontWeight: 700, background: log[key] === n ? "var(--ink)" : "var(--shell)", color: log[key] === n ? "var(--yellow)" : "var(--ink)" }}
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
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
        {TOGGLES.map(({ k, label, icon }) => (
          <button key={k} className={`btn ${log[k] ? "yellow" : "ghost"}`} style={{ height: 48, padding: "0 12px", fontSize: 14 }} aria-pressed={Boolean(log[k])}
            onClick={() => update({ [k]: !log[k] })}>{log[k] ? "✓ " : `${icon} `}{label}</button>
        ))}
      </div>
      {scale("mood", "Humeur")}
      {scale("energy", "Énergie")}
    </div>
  );
}
