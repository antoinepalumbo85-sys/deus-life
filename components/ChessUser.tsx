"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ChessUser({ initial }: { initial: string | null }) {
  const [u, setU] = useState(initial ?? "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/chess", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u }) });
    const j = await r.json();
    setBusy(false);
    setMsg(j.error ?? `Connecté à ${j.user} ✓`);
    if (!j.error) router.refresh();
  }
  return (
    <form onSubmit={save} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
      <label className="field" style={{ flex: "1 1 200px" }}>Pseudo chess.com
        <input value={u} onChange={(e) => setU(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </label>
      <button className="btn dark" disabled={busy || !u.trim()}>{busy ? "…" : initial ? "Changer" : "Relier"}</button>
      {msg && <p className="hint" style={{ width: "100%" }}>{msg}</p>}
    </form>
  );
}
