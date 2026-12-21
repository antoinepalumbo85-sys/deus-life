"use client";
import { useState } from "react";

export function CopyField({ value, label }: { value: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="copyf">
      <span className="hint" style={{ fontSize: 12 }}>{label}</span>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <code style={{ flex: 1, wordBreak: "break-all", fontSize: 12 }}>{value}</code>
        <button className="btn dark" style={{ height: 38, padding: "0 14px", fontSize: 13, flex: "none" }}
          onClick={async () => { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? "Copié ✓" : "Copier"}</button>
      </div>
    </div>
  );
}
