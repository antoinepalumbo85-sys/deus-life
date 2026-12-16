"use client";
import { useState } from "react";

type Challenge = { question: string; propositions: { label: string; value: string }[]; ctx: unknown };

export function EdConnect({ connected }: { connected: boolean }) {
  const [identifiant, setId] = useState("");
  const [motdepasse, setPw] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [done, setDone] = useState(connected);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(url: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Erreur");
      if (j.status === "qcm") setChallenge(j.challenge);
      if (j.status === "ok") {
        setDone(true);
        setChallenge(null);
        setPw("");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done && !challenge) {
    return (
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <span className="chip light" style={{ background: "var(--shell)" }}><span className="dot" style={{ background: "#2F9E5B" }} />Connecté</span>
        <button className="btn ghost" onClick={() => setDone(false)}>Reconnecter</button>
      </div>
    );
  }

  if (challenge) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <p style={{ fontWeight: 700 }}>Question de sécurité ÉcoleDirecte</p>
        <p>{challenge.question}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {challenge.propositions.map((p) => (
            <button key={p.value} className="btn ghost" disabled={busy}
              onClick={() => call("/api/ed/qcm", { identifiant, motdepasse, choice: p.value, ctx: challenge.ctx })}>{p.label}</button>
          ))}
        </div>
        {error && <p className="err">{error}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); call("/api/ed/login", { identifiant, motdepasse }); }} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <label className="field">Identifiant<input autoComplete="username" value={identifiant} onChange={(e) => setId(e.target.value)} required /></label>
      <label className="field">Mot de passe<input type="password" autoComplete="current-password" value={motdepasse} onChange={(e) => setPw(e.target.value)} required /></label>
      {error && <p className="err">{error}</p>}
      <button className="btn dark" disabled={busy}>{busy ? "Connexion…" : "Connecter ÉcoleDirecte"}</button>
    </form>
  );
}
