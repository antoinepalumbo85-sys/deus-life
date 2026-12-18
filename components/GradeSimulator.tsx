"use client";
import { useEffect, useMemo, useState } from "react";
import type { SubjectDetail } from "@/lib/ecoledirecte";

// Simulateur : notes réelles d'ÉcoleDirecte + modifications et ajouts locaux, gardés sur le téléphone.
type Edit = { value?: number; outOf?: number; coef?: number };
type Added = { id: string; subject: string; title: string; value: number; outOf: number; coef: number };
type Sim = { edits: Record<string, Edit>; removed: string[]; added: Added[]; subjectCoefs: Record<string, number> };
type Row = { key: string; title: string; date: string; value: number; outOf: number; coef: number; state: "real" | "edited" | "added" };

const KEY = "deus-sim-v1";
const EMPTY: Sim = { edits: {}, removed: [], added: [], subjectCoefs: {} };
const parse = (s: string) => parseFloat(s.replace(",", "."));
const fmt = (n: number | null) => (n === null ? "–" : n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

function average(rows: { value: number; outOf: number; coef: number }[]) {
  let s = 0, w = 0;
  for (const r of rows) {
    if (!(r.outOf > 0) || !(r.coef > 0) || Number.isNaN(r.value)) continue;
    s += (r.value / r.outOf) * 20 * r.coef;
    w += r.coef;
  }
  return w ? Math.round((s / w) * 100) / 100 : null;
}

function general(list: { avg: number | null; coef: number }[]) {
  let s = 0, w = 0;
  for (const x of list) if (x.avg !== null && x.coef > 0) { s += x.avg * x.coef; w += x.coef; }
  return w ? Math.round((s / w) * 100) / 100 : null;
}

function Delta({ a, b }: { a: number | null; b: number | null }) {
  if (a === null || b === null) return null;
  const d = Math.round((b - a) * 100) / 100;
  if (!d) return null;
  return <span className="delta" style={{ color: d > 0 ? "#2F9E5B" : "var(--coral)" }}>{d > 0 ? "+" : ""}{d.toLocaleString("fr-FR")}</span>;
}

function NumIn({ value, onChange, label, width = 58 }: { value: number; onChange: (n: number) => void; label: string; width?: number }) {
  const [txt, setTxt] = useState(String(value).replace(".", ","));
  useEffect(() => setTxt(String(value).replace(".", ",")), [value]);
  return (
    <input className="num" aria-label={label} inputMode="decimal" value={txt} style={{ width }}
      onChange={(e) => { setTxt(e.target.value); const n = parse(e.target.value); if (!Number.isNaN(n)) onChange(n); }}
      onFocus={(e) => e.target.select()} />
  );
}

export function GradeSimulator({ details }: { details: SubjectDetail[] }) {
  const [sim, setSim] = useState<Sim>(EMPTY);
  const [open, setOpen] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s) setSim({ ...EMPTY, ...s }); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(sim)); }, [sim, ready]);

  const subjects = useMemo(() => details.map((d) => {
    const real = d.notes.map((n) => ({ ...n, state: "real" as const }));
    const rows: Row[] = [
      ...sim.added.filter((a) => a.subject === d.code).map((a) => ({ key: a.id, title: a.title, date: "", value: a.value, outOf: a.outOf, coef: a.coef, state: "added" as const })),
      ...real.filter((n) => !sim.removed.includes(n.key)).map((n) => {
        const e = sim.edits[n.key];
        return e ? { ...n, ...e, state: "edited" as const } : n;
      }),
    ];
    const coef = sim.subjectCoefs[d.code] ?? d.coef;
    return { ...d, rows, coef, realAvg: average(d.notes), simAvg: average(rows) };
  }), [details, sim]);

  const realGeneral = general(details.map((d) => ({ avg: average(d.notes), coef: d.coef })));
  const simGeneral = general(subjects.map((s) => ({ avg: s.simAvg, coef: s.coef })));
  const changes = Object.keys(sim.edits).length + sim.removed.length + sim.added.length + Object.keys(sim.subjectCoefs).length;

  const editNote = (key: string, patch: Edit) => setSim((s) => ({ ...s, edits: { ...s.edits, [key]: { ...s.edits[key], ...patch } } }));
  const editAdded = (id: string, patch: Partial<Added>) => setSim((s) => ({ ...s, added: s.added.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  const remove = (r: Row) => setSim((s) => r.state === "added" ? { ...s, added: s.added.filter((a) => a.id !== r.key) } : { ...s, removed: [...s.removed, r.key] });
  const resetNote = (key: string) => setSim((s) => { const { [key]: _, ...edits } = s.edits; return { ...s, edits }; });
  const add = (code: string) => setSim((s) => ({ ...s, added: [{ id: `sim-${Date.now()}`, subject: code, title: "Note prévue", value: 15, outOf: 20, coef: 1 }, ...s.added] }));

  return (
    <section className="card sim">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2>Détail des notes et simulation</h2>
          <p className="hint" style={{ marginTop: 4 }}>Modifie une note, son coef ou ajoute-en pour prévoir. Rien n'est envoyé à ÉcoleDirecte.</p>
        </div>
        <div className="simgen">
          <div><p className="hint">Réelle</p><strong>{fmt(realGeneral)}</strong></div>
          <span aria-hidden="true" style={{ opacity: .4 }}>→</span>
          <div><p className="hint">Simulée</p><strong style={{ color: changes ? "var(--ink)" : undefined }}>{fmt(simGeneral)}</strong></div>
          <Delta a={realGeneral} b={simGeneral} />
        </div>
      </div>
      {changes > 0 && (
        <button className="btn ghost" style={{ height: 40, marginTop: 12, fontSize: 14 }} onClick={() => setSim(EMPTY)}>Tout remettre comme sur ED ({changes} modif{changes > 1 ? "s" : ""})</button>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
        {subjects.map((s) => {
          const isOpen = open === s.code;
          const touched = s.rows.some((r) => r.state !== "real") || s.rows.length !== s.notes.length || sim.subjectCoefs[s.code] !== undefined;
          return (
            <div key={s.code} className={`subj ${isOpen ? "open" : ""}`}>
              <button className="subj-head" onClick={() => setOpen(isOpen ? null : s.code)} aria-expanded={isOpen}>
                <span style={{ flex: 1, textAlign: "left", fontWeight: 700, textTransform: "capitalize" }}>{s.name.toLowerCase()}{touched && <i className="dotmark" />}</span>
                <span className="hint" style={{ fontSize: 12 }}>{s.rows.length} note{s.rows.length > 1 ? "s" : ""}</span>
                <strong style={{ minWidth: 52, textAlign: "right" }}>{fmt(s.simAvg)}</strong>
                <Delta a={s.realAvg} b={s.simAvg} />
                <span className="chev" aria-hidden="true">›</span>
              </button>
              <div className="subj-body"><div>
                <div className="subj-tools">
                  <label className="hint" style={{ display: "flex", alignItems: "center", gap: 8 }}>Coef matière
                    <NumIn label={`Coef ${s.name}`} value={s.coef} onChange={(n) => setSim((x) => ({ ...x, subjectCoefs: { ...x.subjectCoefs, [s.code]: n } }))} width={50} />
                  </label>
                  <button className="btn dark" style={{ height: 38, padding: "0 16px", fontSize: 14 }} onClick={() => add(s.code)}>+ Ajouter une note</button>
                </div>
                {s.rows.length === 0 && <p className="hint" style={{ padding: "6px 2px" }}>Aucune note pour l'instant.</p>}
                {s.rows.map((r) => (
                  <div key={r.key} className={`note ${r.state}`}>
                    <div className="note-t">
                      {r.state === "added"
                        ? <input className="txt" aria-label="Nom de la note" value={r.title} onChange={(e) => editAdded(r.key, { title: e.target.value })} />
                        : <span>{r.title || "Évaluation"}</span>}
                      <span className="hint" style={{ fontSize: 12 }}>
                        {r.state === "added" ? "Ajoutée" : new Date(r.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                        {r.state === "edited" && <> · modifiée · <button className="link" onClick={() => resetNote(r.key)}>annuler</button></>}
                      </span>
                    </div>
                    <div className="note-v">
                      <NumIn label="Note" value={r.value} onChange={(n) => r.state === "added" ? editAdded(r.key, { value: n }) : editNote(r.key, { value: n })} />
                      <span className="hint">/</span>
                      <NumIn label="Sur" value={r.outOf} width={46} onChange={(n) => r.state === "added" ? editAdded(r.key, { outOf: n }) : editNote(r.key, { outOf: n })} />
                      <span className="hint" style={{ marginLeft: 4 }}>×</span>
                      <NumIn label="Coef" value={r.coef} width={46} onChange={(n) => r.state === "added" ? editAdded(r.key, { coef: n }) : editNote(r.key, { coef: n })} />
                      <button className="x" aria-label="Retirer cette note" onClick={() => remove(r)}>✕</button>
                    </div>
                  </div>
                ))}
                {sim.removed.some((k) => s.notes.some((n) => n.key === k)) && (
                  <button className="link" style={{ marginTop: 6 }} onClick={() => setSim((x) => ({ ...x, removed: x.removed.filter((k) => !s.notes.some((n) => n.key === k)) }))}>Remettre les notes retirées</button>
                )}
              </div></div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
