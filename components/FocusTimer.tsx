"use client";
import { useEffect, useRef, useState } from "react";

const BLOCK = 45 * 60;
const KEY = "deus-focus-end";

export function FocusTimer({ doneToday }: { doneToday: number }) {
  const [left, setLeft] = useState(BLOCK);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(doneToday);
  const endAt = useRef<number | null>(null);

  // Le bloc continue même si tu changes de page ou fermes l'app : la fin est gardée sur le téléphone.
  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved) {
      endAt.current = saved;
      setLeft(Math.max(0, Math.round((saved - Date.now()) / 1000)));
      setRunning(true);
    }
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(async () => {
      const rest = Math.max(0, Math.round(((endAt.current ?? 0) - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        setRunning(false);
        clearInterval(id);
        localStorage.removeItem(KEY);
        setLeft(BLOCK);
        setDone(done + 1);
        try {
          const r = await fetch("/api/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ focusBlock: true }) });
          const j = await r.json();
          if (typeof j.focusBlocks === "number") setDone(j.focusBlocks);
        } catch {}
        if ("Notification" in window && Notification.permission === "granted") navigator.serviceWorker?.controller?.postMessage({ type: "notify", title: "Bloc focus terminé ✅", body: "Pause de 10 minutes." });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running, done]);

  const pct = 1 - left / BLOCK;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, textAlign: "center" }}>
      <div style={{ width: 190, height: 190, borderRadius: "50%", background: `conic-gradient(var(--yellow) ${pct * 360}deg, var(--ink-2) 0)`, boxShadow: running ? "0 0 40px rgba(246,201,69,.25)" : "none", transition: "box-shadow .6s ease", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 170, height: 170, borderRadius: "50%", background: "var(--ink)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <strong style={{ fontSize: 42, fontWeight: 700 }}>{mm}:{ss}</strong>
          <span className="hint">bloc {Math.min(done + 1, 2)} sur 2 · {done} fait{done > 1 ? "s" : ""}</span>
        </div>
      </div>
      <p className="hint">Active le mode Concentration de ton iPhone pendant le bloc.</p>
      <div style={{ display: "flex", gap: 10 }}>
        {!running ? (
          <button className="btn yellow" onClick={() => {
            endAt.current = Date.now() + left * 1000;
            localStorage.setItem(KEY, String(endAt.current));
            setRunning(true);
            if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
          }}>{left === BLOCK ? "Lancer le bloc" : "Reprendre"}</button>
        ) : (
          <button className="btn yellow" onClick={() => { localStorage.removeItem(KEY); setRunning(false); }}>Pause</button>
        )}
        {left !== BLOCK && !running && <button className="btn ghost" onClick={() => setLeft(BLOCK)}>Annuler</button>}
      </div>
    </div>
  );
}
