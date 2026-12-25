"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export const ROUTES = ["/", "/scolarite", "/competences", "/routines", "/reglages"];
const NAMES = ["Accueil", "Scolarité", "Compétences", "Routines", "Réglages"];

export function useRefresh() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await fetch("/api/refresh", { method: "POST" });
      router.refresh();
      window.dispatchEvent(new CustomEvent("deus-toast", { detail: "Données actualisées ✓" }));
    } finally {
      setTimeout(() => setBusy(false), 900);
    }
  }, [busy, router]);
  return { busy, run };
}

export function RefreshButton() {
  const { busy, run } = useRefresh();
  return (
    <button className={`refresh ${busy ? "spin" : ""}`} onClick={run} aria-label="Actualiser ÉcoleDirecte et Strava (R)" title="Actualiser ÉcoleDirecte et Strava (R)">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
    </button>
  );
}

// Raccourcis clavier (PC) : 1 à 5 pour les onglets, R pour actualiser, ? pour l'aide.
export function Shortcuts() {
  const router = useRouter();
  const { run } = useRefresh();
  const [help, setHelp] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onToast = (e: Event) => { setToast((e as CustomEvent).detail); setTimeout(() => setToast(null), 1800); };
    window.addEventListener("deus-toast", onToast);
    return () => window.removeEventListener("deus-toast", onToast);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= ROUTES.length) { e.preventDefault(); router.push(ROUTES[n - 1]); }
      else if (e.key === "r" || e.key === "R") { e.preventDefault(); run(); }
      else if (e.key === "?") setHelp((h) => !h);
      else if (e.key === "Escape") setHelp(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, run]);

  return (
    <>
      {help && (
        <div className="kbd-help" onClick={() => setHelp(false)}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Raccourcis clavier">
            <h2 style={{ marginBottom: 14 }}>Raccourcis clavier</h2>
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 16px", alignItems: "center", fontSize: 14 }}>
              {NAMES.map((name, i) => <Fragment key={name}><kbd>{i + 1}</kbd><span>{name}</span></Fragment>)}
              <kbd>R</kbd><span>Actualiser ÉcoleDirecte et Strava</span>
              <kbd>?</kbd><span>Afficher ou masquer cette aide</span>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
