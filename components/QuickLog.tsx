"use client";
import { useState } from "react";

type DayLog = { shower?: boolean; mood?: number; energy?: number; focusBlocks?: number };

async function send(body: object): Promise<DayLog> {
  const r = await fetch("/api/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}

export function QuickLog({ initial }: { initial: DayLog }) {
  const [log, setLog] = useState<DayLog>(initial);
  // Mise à jour immédiate à l'écran, puis synchronisation ; retour arrière si l'envoi échoue.
  const update = (patch: DayLog) => {
    const before = log;
    setLog({ ...log, ...patch });
    send(patch).then(setLog).catch(() => setLog(before));
  };
  const scale = (key: "mood" | "energy", label: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <span style={{ fontSize: 14, fontWeight: 600, width: 64 }}>{label}</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          aria-label={`${label} ${n} sur 5`}
          aria-pressed={log[key] === n}
          onClick={() => update({ [key]: n })}
          style={{ width: 40, height: 40, borderRadius: "50%", border: 0, fontWeight: 700, background: log[key] === n ? "var(--ink)" : "var(--shell)", color: log[key] === n ? "var(--yellow)" : "var(--ink)" }}
        >{n}</button>
      ))}
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {scale("mood", "Humeur")}
      {scale("energy", "Énergie")}
      <button
        className={`btn ${log.shower ? "yellow" : "ghost"}`}
        aria-pressed={Boolean(log.shower)}
        onClick={() => update({ shower: !log.shower })}
      >{log.shower ? "Douche froide faite" : "Douche froide"}</button>
    </div>
  );
}
