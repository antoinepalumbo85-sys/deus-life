"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

// Saisie du sommeil sans Raccourci ni montre : 1 tap au coucher et au lever, ou saisie d'une nuit.
export function SleepLog({ pendingSince, today }: { pendingSince: string | null; today: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(pendingSince);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(false);
  const [date, setDate] = useState(today);
  const [bed, setBed] = useState("22:45");
  const [wake, setWake] = useState("06:15");
  const [msg, setMsg] = useState("");

  async function post(body: object) {
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/sommeil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!r.ok) { setMsg("Échec de l'enregistrement, réessaie."); return false; }
    router.refresh();
    return true;
  }

  const now = () => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(new Date());

  return (
    <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {pending ? (
          <button className="btn yellow" disabled={busy} onClick={async () => { if (await post({ action: "wake" })) { setPending(null); setMsg(`Réveil noté à ${now()} ☀️`); } }}>Je me lève</button>
        ) : (
          <button className="btn yellow" disabled={busy} onClick={async () => { if (await post({ action: "bed" })) { setPending(now()); setMsg(`Coucher noté à ${now()}. Bonne nuit 🌙`); } }}>Je me couche</button>
        )}
        <button className="btn" style={{ background: "#2C2C2F", color: "#fff" }} onClick={() => setForm(!form)}>{form ? "Fermer" : "Saisir une nuit"}</button>
      </div>
      {pending && !msg && <p className="hint">Couché depuis {pending}. Appuie sur « Je me lève » au réveil.</p>}
      {form && (
        <form className="sleepform" onSubmit={async (e) => { e.preventDefault(); if (await post({ date, bed, wake })) { setForm(false); setMsg("Nuit enregistrée ✓"); } }}>
          <label>Réveil le<input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required /></label>
          <label>Coucher<input type="time" value={bed} onChange={(e) => setBed(e.target.value)} required /></label>
          <label>Lever<input type="time" value={wake} onChange={(e) => setWake(e.target.value)} required /></label>
          <button className="btn yellow" disabled={busy} style={{ alignSelf: "flex-end" }}>Enregistrer</button>
        </form>
      )}
      {msg && <p className="hint" style={{ color: "#E7E1D8" }}>{msg}</p>}
    </div>
  );
}
