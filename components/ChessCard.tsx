import type { Chess } from "@/lib/chess";

// Petit graphique du classement (série la plus jouée), en SVG.
export function ChessCard({ chess, error }: { chess: Chess | null; error?: string }) {
  if (!chess) {
    return (
      <section className="card">
        <h2>Échecs</h2>
        <p className="empty" style={{ marginTop: 14 }}>{error ? `chess.com ne répond pas pour l'instant (${error}). Nouvel essai dans quelques minutes.` : "Relie ton pseudo chess.com dans Réglages pour suivre ton classement."}</p>
      </section>
    );
  }
  const main = chess.series[0];
  const pts = main?.points ?? [];
  const W = 600, H = 160, P = 8;
  let path = "", area = "", minR = 0, maxR = 0;
  if (pts.length > 1) {
    minR = Math.min(...pts.map((p) => p.r));
    maxR = Math.max(...pts.map((p) => p.r));
    const t0 = pts[0].t, t1 = pts.at(-1)!.t;
    const x = (t: number) => P + ((t - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
    const y = (r: number) => P + (1 - (r - minR) / Math.max(1, maxR - minR)) * (H - 2 * P);
    path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.r).toFixed(1)}`).join(" ");
    area = `${path} L${x(t1).toFixed(1)},${H} L${x(t0).toFixed(1)},${H} Z`;
  }
  const delta = pts.length > 1 ? pts.at(-1)!.r - pts[0].r : 0;
  const { win, draw, loss } = chess.last30;

  return (
    <section className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <h2>Échecs · {main?.label ?? "classement"}</h2>
        <span className="hint">{chess.user} · 6 derniers mois</span>
      </div>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "flex-end", marginTop: 14 }}>
        <div><strong className="big">{main?.current ?? "–"}</strong><p className="hint">classement actuel{main?.best ? ` · record ${main.best}` : ""}</p></div>
        {pts.length > 1 && <div><strong style={{ fontSize: 22, color: delta >= 0 ? "#2F9E5B" : "var(--coral)" }}>{delta >= 0 ? "+" : ""}{delta}</strong><p className="hint">sur la période</p></div>}
        <div><strong style={{ fontSize: 22 }}>{win} / {draw} / {loss}</strong><p className="hint">V / N / D sur 30 jours</p></div>
      </div>
      {pts.length > 1 ? (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: "100%", height: 160, marginTop: 18, display: "block" }} role="img" aria-label={`Classement de ${pts[0].r} à ${pts.at(-1)!.r}`}>
          <defs><linearGradient id="chessFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#F6C945" stopOpacity=".45" /><stop offset="1" stopColor="#F6C945" stopOpacity="0" /></linearGradient></defs>
          <path d={area} fill="url(#chessFill)" />
          <path className="draw" d={path} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength={1} />
        </svg>
      ) : <p className="empty" style={{ marginTop: 14 }}>Pas encore assez de parties classées pour tracer une courbe.</p>}
      {pts.length > 1 && <div className="hint" style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 6 }}><span>min {minR}</span><span>max {maxR}</span></div>}
      {chess.series.length > 1 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
          {chess.series.slice(1).map((s) => <span key={s.cls} className="chip" style={{ background: "var(--shell)" }}>{s.label} {s.current ?? "–"}</span>)}
        </div>
      )}
    </section>
  );
}
