"use client";
import { useState } from "react";
import { Logo } from "@/components/Icons";

export default function Connexion() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    if (r.ok) window.location.href = "/";
    else setError((await r.json()).error ?? "Erreur");
    setBusy(false);
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <form onSubmit={submit} className="card" style={{ width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><h1 style={{ fontSize: 24, fontWeight: 800 }}>Deus Life</h1></div>
        <label className="field">Mot de passe
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="err">{error}</p>}
        <button className="btn dark" disabled={busy}>Entrer</button>
      </form>
    </div>
  );
}
