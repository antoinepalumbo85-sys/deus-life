"use client";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  checkAnswer, counts, dayCounters, delayLabel, emptyMemo, isLearning, memoDay, next, pick,
  type Card, type CardType, type Deck, type MemoState,
} from "@/lib/memo";

type View = "home" | "deck" | "study" | "add" | "browse" | "stats" | "settings";
const TY: [CardType, string][] = [["in", "Saisir la réponse"], ["b", "Basique"]];
const DIRS: [NonNullable<Deck["dir"]>, string][] = [["n", "Recto → Verso"], ["r", "Verso → Recto"], ["x", "Au hasard"]];
const RATES = [
  { r: 1 as const, label: "À revoir", cls: "r1" },
  { r: 2 as const, label: "Difficile", cls: "r2" },
  { r: 3 as const, label: "Bien", cls: "r3" },
  { r: 4 as const, label: "Facile", cls: "r4" },
];

export function MemoApp({ initial }: { initial: MemoState | null }) {
  const S = useRef<MemoState>(initial ?? emptyMemo());
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [view, setView] = useState<View>("home");
  const [deckId, setDeckId] = useState<number | null>(null);
  const [sync, setSync] = useState<"ok" | "saving" | "err">("ok");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Enregistrement sur le serveur (groupé), pour retrouver les cartes sur PC et téléphone.
  const flush = useCallback(async (keepalive = false) => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    try {
      setSync("saving");
      const r = await fetch("/api/memo", { method: "PUT", body: JSON.stringify(S.current), keepalive, headers: { "content-type": "application/json" } });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (j.stale && j.state) { S.current = j.state; bump(); }
      setSync("ok");
    } catch { setSync("err"); }
  }, []);
  const commit = useCallback(() => {
    S.current.v = Date.now();
    bump();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }, [flush]);
  useEffect(() => {
    const out = () => { if (timer.current) void flush(true); };
    // Au retour sur l'onglet, on récupère ce qui a été révisé sur l'autre appareil.
    const back = async () => {
      if (document.visibilityState !== "visible" || timer.current) return;
      try {
        const j = await (await fetch("/api/memo", { cache: "no-store" })).json();
        if (j.state && (j.state.v ?? 0) > (S.current.v ?? 0)) { S.current = j.state; bump(); }
      } catch {}
    };
    const vis = () => (document.visibilityState === "hidden" ? out() : void back());
    addEventListener("pagehide", out);
    document.addEventListener("visibilitychange", vis);
    return () => { removeEventListener("pagehide", out); document.removeEventListener("visibilitychange", vis); };
  }, [flush]);

  const s = S.current;
  const go = (v: View) => { setView(v); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openDeck = (id: number) => { setDeckId(id); go("deck"); };
  const deck = s.decks.find((d) => d.id === deckId) ?? null;
  const tab = view === "deck" || view === "settings" || view === "study" ? "home" : view;

  return (
    <div className="memo">
      {view !== "study" && (
        <div className="memo-bar">
          <div className="seg" role="tablist" aria-label="Mémo">
            {([["home", "Paquets"], ["add", "Ajouter"], ["browse", "Cartes"], ["stats", "Stats"]] as const).map(([v, l]) => (
              <button key={v} className={tab === v ? "on" : ""} onClick={() => go(v)}>{l}</button>
            ))}
          </div>
          <span className={`memo-sync ${sync}`} title="Synchronisation PC ↔ téléphone">
            {sync === "saving" ? "Enregistrement…" : sync === "err" ? "Hors ligne, réessai…" : "Synchronisé"}
          </span>
        </div>
      )}
      <div key={view + (deckId ?? "")} className="memo-view">
        {view === "home" && <Home s={s} open={openDeck} commit={commit} settings={() => go("settings")} add={() => go("add")} />}
        {view === "deck" && deck && <DeckView s={s} deck={deck} commit={commit} back={() => go("home")} study={() => go("study")} />}
        {view === "study" && deck && <Study s={s} deck={deck} commit={commit} quit={() => go("deck")} />}
        {view === "add" && <Add s={s} commit={commit} />}
        {view === "browse" && <Browse s={s} commit={commit} />}
        {view === "stats" && <Stats s={s} />}
        {view === "settings" && <Settings s={s} commit={commit} back={() => go("home")} replace={(n) => { S.current = n; commit(); }} />}
      </div>
      {sync === "err" && <p className="hint" style={{ marginTop: 10 }}>Pas de connexion : tes révisions restent sur cet appareil tant que la page est ouverte. <button className="lnk" onClick={() => void flush()}>Réessayer</button></p>}
    </div>
  );
}

function Counts({ k, big, cur }: { k: { nw: number; lr: number; rv: number }; big?: boolean; cur?: "nw" | "lr" | "rv" }) {
  return (
    <div className={`memo-cn${big ? " big" : ""}`}>
      {([["nw", "Nouvelles"], ["lr", "À apprendre"], ["rv", "À revoir"]] as const).map(([a, l]) => (
        <span key={a} className={`${a}${cur === a ? " u" : ""}`}><b key={k[a]}>{k[a]}</b><small>{l}</small></span>
      ))}
    </div>
  );
}

function Home({ s, open, commit, settings, add }: { s: MemoState; open: (id: number) => void; commit: () => void; settings: () => void; add: () => void }) {
  const [name, setName] = useState("");
  const create = () => {
    const n = name.trim(); if (!n) return;
    const id = s.n++; s.decks.push({ id, name: n }); setName(""); commit();
  };
  const rows = s.decks.map((d) => ({ d, k: counts(s, d.id), total: s.cards.filter((c) => c.d === d.id).length }));
  const due = rows.reduce((a, r) => a + r.k.nw + r.k.lr + r.k.rv, 0);
  return (
    <section className="card">
      <div className="memo-head">
        <div><h2>Mes paquets</h2><p className="hint">{s.cards.length ? `${due} carte${due > 1 ? "s" : ""} à étudier aujourd'hui · ${s.cards.length} au total` : "Crée un paquet, puis ajoute tes premières cartes."}</p></div>
        <button className="lnk" onClick={settings}>Réglages</button>
      </div>
      <div className="memo-decks">
        <div className="memo-dl hd"><span /><small>Nouv.</small><small>Appr.</small><small>Rev.</small></div>
        {rows.map(({ d, k, total }) => (
          <button key={d.id} className="memo-dl" onClick={() => open(d.id)}>
            <span><strong>{d.name}</strong><small>{total} carte{total > 1 ? "s" : ""}</small></span>
            <b className={`nw${k.nw ? "" : " z"}`}>{k.nw}</b><b className={`lr${k.lr ? "" : " z"}`}>{k.lr}</b><b className={`rv${k.rv ? "" : " z"}`}>{k.rv}</b>
          </button>
        ))}
      </div>
      <div className="memo-row">
        <input className="memo-in" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Nom du nouveau paquet (ex. Anglais)" />
        <button className="btn dark" onClick={create}>Créer</button>
      </div>
      {!s.cards.length && <button className="btn yellow" style={{ width: "100%", marginTop: 12 }} onClick={add}>Ajouter des cartes</button>}
    </section>
  );
}

function DeckView({ s, deck, commit, back, study }: { s: MemoState; deck: Deck; commit: () => void; back: () => void; study: () => void }) {
  const [conf, setConf] = useState(false);
  const k = counts(s, deck.id), none = !k.nw && !k.lr && !k.rv;
  const C = s.cards.filter((c) => c.d === deck.id), basic = C.filter((c) => c.ty !== "in").length;
  const del = () => {
    s.decks = s.decks.filter((d) => d.id !== deck.id); s.cards = s.cards.filter((c) => c.d !== deck.id);
    if (!s.decks.length) s.decks.push({ id: s.n++, name: "Par défaut" });
    commit(); back();
  };
  return (
    <section className="card memo-deck">
      <button className="lnk" onClick={back}>‹ Paquets</button>
      <h2 className="memo-title">{deck.name}</h2>
      <Counts k={k} big />
      {none && <p className="memo-done">{C.length ? "Bravo, tu as terminé ce paquet pour aujourd'hui 🎉" : "Ce paquet est vide : ajoute des cartes dans l'onglet Ajouter."}</p>}
      <p className="memo-label">Sens des cartes</p>
      <div className="seg memo-seg3">
        {DIRS.map(([v, l]) => <button key={v} className={(deck.dir ?? "n") === v ? "on" : ""} onClick={() => { deck.dir = v; commit(); }}>{l}</button>)}
      </div>
      <button className="btn yellow memo-go" disabled={none} onClick={study}>Étudier maintenant</button>
      <div className="memo-links">
        {C.length > 0 && (
          <button className="lnk" onClick={() => { const ty: CardType = basic ? "in" : "b"; C.forEach((c) => (c.ty = ty)); commit(); }}>
            {basic ? `Passer ${basic} carte${basic > 1 ? "s" : ""} en « Saisir la réponse »` : "Repasser tout le paquet en « Basique »"}
          </button>
        )}
        {conf ? (
          <span className="memo-confirm">Supprimer « {deck.name} » et ses {C.length} cartes ? <button className="lnk danger" onClick={del}>Supprimer</button> <button className="lnk" onClick={() => setConf(false)}>Annuler</button></span>
        ) : <button className="lnk" onClick={() => setConf(true)}>Supprimer le paquet</button>}
      </div>
    </section>
  );
}

function Study({ s, deck, commit, quit }: { s: MemoState; deck: Deck; commit: () => void; quit: () => void }) {
  const pickNext = () => {
    const c = pick(s, deck.id), m = deck.dir ?? "n";
    return { c, flip: m === "r" || (m === "x" && Math.random() < 0.5), n: Date.now() };
  };
  const [cur, setCur] = useState(pickNext);
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState("");
  const [undo, setUndo] = useState<{ c: Card; dc: string; lg: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const c = cur.c;
  const front = c ? (cur.flip ? c.b : c.f) : "", backTxt = c ? (cur.flip ? c.f : c.b) : "";

  const show = () => setShown(true);
  const rate = (r: 1 | 2 | 3 | 4) => {
    if (!c) return;
    const D = dayCounters(s), d = memoDay();
    setUndo({ c: { ...c }, dc: JSON.stringify(D), lg: s.log[d] || 0 });
    if (c.t === 0) D.n[c.d] = (D.n[c.d] || 0) + 1; else if (c.t === 2) D.r[c.d] = (D.r[c.d] || 0) + 1;
    Object.assign(c, next(s, c, r)); s.log[d] = (s.log[d] || 0) + 1;
    commit(); setCur(pickNext()); setShown(false); setTyped("");
  };
  const doUndo = () => {
    if (!undo) return;
    const card = s.cards.find((x) => x.id === undo.c.id); if (!card) return;
    Object.assign(card, undo.c); s.dc = JSON.parse(undo.dc); s.log[memoDay()] = undo.lg;
    setUndo(null); commit(); setCur({ c: card, flip: cur.flip, n: Date.now() }); setShown(false); setTyped("");
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); show(); }
      else if (shown && "1234".includes(e.key) && e.key.length === 1) { e.preventDefault(); rate(+e.key as 1 | 2 | 3 | 4); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  useEffect(() => { if (!shown) input.current?.focus({ preventScroll: true }); }, [cur.n, shown]);

  const bar = (
    <div className="memo-studybar">
      <button className="lnk" onClick={quit}>‹ Quitter</button>
      <strong>{deck.name}</strong>
      <button className="lnk" disabled={!undo} onClick={doUndo}>Annuler</button>
    </div>
  );
  if (!c) return (
    <section className="card memo-deck">{bar}
      <div className="memo-finish"><span>🎉</span><h2>Terminé !</h2><p className="hint">Tu as fini ce paquet pour le moment. Reviens demain pour les prochaines révisions.</p></div>
      <button className="btn dark memo-go" onClick={quit}>Retour au paquet</button>
    </section>
  );
  const k = counts(s, deck.id), ty = c.t === 0 ? "nw" : c.t === 2 ? "rv" : "lr";
  const inp = c.ty === "in", v = shown && inp ? checkAnswer(typed, backTxt) : null;
  return (
    <section className="memo-study">
      {bar}
      <div key={cur.n} className={`memo-card${shown ? " flip" : ""}`} onClick={() => !shown && !inp && show()}>
        <div className="memo-face">{front}</div>
        {shown && <>
          <hr />
          <div className="memo-ans">{backTxt}</div>
          {v && <p className={`memo-cmp ${v.k}`}>{v.m}</p>}
        </>}
        {!shown && !inp && <small className="memo-tap">Touche la carte ou appuie sur Espace</small>}
      </div>
      {!shown && inp && (
        <input ref={input} className="memo-in memo-type" value={typed} onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); show(); } }}
          placeholder="Tape ta réponse" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" />
      )}
      <Counts k={k} cur={ty} />
      {!shown ? (
        <button className="btn dark memo-go" onClick={show}>{inp ? "Vérifier" : "Afficher la réponse"}</button>
      ) : (
        <div className="memo-rate">
          {RATES.map(({ r, label, cls }) => (
            <button key={r} className={cls} onClick={() => rate(r)}>
              {label}<small>{delayLabel(s, c, r)}</small><kbd>{r}</kbd>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Add({ s, commit }: { s: MemoState; commit: () => void }) {
  const [d, setD] = useState(s.decks[0]?.id ?? 1);
  const [ty, setTy] = useState<CardType>(s.cfg.ty ?? "in");
  const [f, setF] = useState(""), [b, setB] = useState(""), [msg, setMsg] = useState("");
  const front = useRef<HTMLTextAreaElement>(null);
  const add = () => {
    if (!f.trim() || !b.trim()) { setMsg("Remplis le recto et le verso."); return; }
    s.cards.push({ id: s.n++, d, f: f.trim(), b: b.trim(), ty, t: 0, due: 0, iv: 0, ease: s.cfg.ez / 100, left: 0, lapses: 0 });
    commit(); setF(""); setB(""); setMsg("Carte ajoutée ✓"); front.current?.focus();
  };
  return (
    <section className="card memo-form">
      <h2>Nouvelle carte</h2>
      <p className="hint">« Saisir la réponse » : tu tapes la réponse avant de la voir. Astuce : Ctrl + Entrée pour ajouter.</p>
      <div className="memo-two">
        <label>Paquet<select className="memo-in" value={d} onChange={(e) => setD(+e.target.value)}>{s.decks.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Type<select className="memo-in" value={ty} onChange={(e) => setTy(e.target.value as CardType)}>{TY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <div className="memo-two" onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) add(); }}>
        <label>Recto<textarea ref={front} className="memo-in" value={f} onChange={(e) => setF(e.target.value)} placeholder="Question ou terme" /></label>
        <label>Verso<textarea className="memo-in" value={b} onChange={(e) => setB(e.target.value)} placeholder="Réponse" /></label>
      </div>
      <button className="btn dark memo-go" onClick={add}>Ajouter la carte</button>
      <p className="memo-msg" key={msg + s.cards.length}>{msg}</p>
    </section>
  );
}

function status(c: Card) {
  return c.t === 0 ? "Nouvelle" : isLearning(c) ? "En apprentissage" : `Révision dans ${Math.max(0, c.due - memoDay())} j`;
}

function Browse({ s, commit }: { s: MemoState; commit: () => void }) {
  const [bf, setBf] = useState("all"), [q, setQ] = useState(""), [edit, setEdit] = useState<number | null>(null);
  const [ef, setEf] = useState(""), [eb, setEb] = useState(""), [ed, setEd] = useState(0), [et, setEt] = useState<CardType>("b");
  const qq = q.toLowerCase();
  const cs = s.cards.filter((c) => (bf === "all" || c.d === +bf) && (c.f + " " + c.b).toLowerCase().includes(qq));
  const deckName = (id: number) => s.decks.find((d) => d.id === id)?.name ?? "";
  const start = (c: Card) => { setEdit(c.id); setEf(c.f); setEb(c.b); setEd(c.d); setEt(c.ty ?? "b"); };
  const save = (c: Card) => { c.f = ef.trim() || c.f; c.b = eb.trim() || c.b; c.d = ed; c.ty = et; setEdit(null); commit(); };
  const del = (id: number) => { s.cards = s.cards.filter((c) => c.id !== id); setEdit(null); commit(); };
  return (
    <section className="card">
      <div className="memo-head"><div><h2>Cartes</h2><p className="hint">{cs.length} carte{cs.length > 1 ? "s" : ""}{cs.length > 150 ? " (les 150 dernières)" : ""}</p></div></div>
      <div className="memo-two">
        <select className="memo-in" value={bf} onChange={(e) => setBf(e.target.value)}><option value="all">Tous les paquets</option>{s.decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <input className="memo-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" type="search" />
      </div>
      <div className="memo-list">
        {cs.slice(-150).reverse().map((c) => c.id === edit ? (
          <div key={c.id} className="memo-item edit">
            <textarea className="memo-in" value={ef} onChange={(e) => setEf(e.target.value)} />
            <textarea className="memo-in" value={eb} onChange={(e) => setEb(e.target.value)} />
            <div className="memo-two">
              <select className="memo-in" value={ed} onChange={(e) => setEd(+e.target.value)}>{s.decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
              <select className="memo-in" value={et} onChange={(e) => setEt(e.target.value as CardType)}>{TY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
            <div className="memo-row">
              <button className="btn dark" onClick={() => save(c)}>Enregistrer</button>
              <button className="btn ghost" onClick={() => setEdit(null)}>Annuler</button>
              <button className="btn ghost danger" onClick={() => del(c.id)}>Supprimer</button>
            </div>
          </div>
        ) : (
          <button key={c.id} className="memo-item" onClick={() => start(c)}>
            <span className="f">{c.f}</span><span className="b">{c.b}</span>
            <small>{deckName(c.d)} · {status(c)}{c.ty === "in" ? " · Saisir la réponse" : ""}</small>
          </button>
        ))}
        {!cs.length && <p className="empty">Aucune carte{q ? " pour cette recherche" : ""}.</p>}
      </div>
    </section>
  );
}

function Stats({ s }: { s: MemoState }) {
  const [hl, setHl] = useState("");
  const t = memoDay(), L = s.log;
  let mx = 1, y = 0, days = 0;
  for (let i = 0; i < 365; i++) { const v = L[t - i] || 0; mx = Math.max(mx, v); if (v) { days++; y += v; } }
  const wd = (new Date().getDay() + 6) % 7, start = t - wd - 52 * 7;
  let streak = 0, d = L[t] ? t : t - 1; while (L[d]) { streak++; d--; }
  const fmt = (dd: number, o: Intl.DateTimeFormatOptions) => new Date(dd * 864e5).toLocaleDateString("fr-FR", { ...o, timeZone: "UTC" });
  const cols = [];
  let lm = -1;
  for (let w = 0; w < 53; w++) {
    const mo = new Date((start + w * 7) * 864e5).getUTCMonth();
    cols.push(
      <div key={w} className="memo-col">
        <b>{mo !== lm ? fmt(start + w * 7, { month: "short" }) : ""}</b>
        {Array.from({ length: 7 }, (_, r) => {
          const dd = start + w * 7 + r;
          if (dd > t) return <i key={r} className="h x" />;
          const v = L[dd] || 0;
          return <i key={r} className={`h h${v ? Math.ceil((v / mx) * 4) : 0}`} style={{ animationDelay: `${w * 9}ms` }}
            onClick={() => setHl(`${fmt(dd, { day: "numeric", month: "long", year: "numeric" })} : ${v} révision${v > 1 ? "s" : ""}`)} title={`${fmt(dd, { day: "numeric", month: "short" })} · ${v}`} />;
        })}
      </div>,
    );
    lm = mo;
  }
  const mature = s.cards.filter((c) => c.t === 2 && c.iv >= 21).length;
  return (
    <section className="card">
      <div className="memo-head"><div><h2>Statistiques</h2><p className="hint">Révisions des 12 derniers mois. Touche une case pour le détail.</p></div></div>
      <div className="memo-hm" ref={(el) => { if (el) el.scrollLeft = el.scrollWidth; }}>{cols}</div>
      <p className="memo-msg">{hl}</p>
      <div className="memo-st">
        <div className="tile yellow"><strong>{L[t] || 0}</strong><small>aujourd'hui</small></div>
        <div className="tile"><strong>{streak} j</strong><small>série en cours</small></div>
        <div className="tile"><strong>{Math.round(days / 3.65)} %</strong><small>jours étudiés ({days}/365)</small></div>
        <div className="tile"><strong>{y}</strong><small>révisions sur l'année</small></div>
        <div className="tile"><strong>{s.cards.length}</strong><small>cartes au total</small></div>
        <div className="tile"><strong>{mature}</strong><small>cartes maîtrisées (21 j+)</small></div>
      </div>
    </section>
  );
}

function Settings({ s, commit, back, replace }: { s: MemoState; commit: () => void; back: () => void; replace: (n: MemoState) => void }) {
  const [io, setIo] = useState(""), [msg, setMsg] = useState(""), [d, setD] = useState(s.decks[0]?.id ?? 1);
  const g = s.cfg;
  const num = (k: "nd" | "rd" | "gi" | "ei" | "ez", l: string) => (
    <label>{l}<input className="memo-in" type="number" inputMode="numeric" defaultValue={g[k]} onBlur={(e) => { g[k] = +e.target.value || g[k]; commit(); }} /></label>
  );
  const steps = (k: "ls" | "rs", l: string) => (
    <label>{l}<input className="memo-in" defaultValue={g[k]} onBlur={(e) => { if (/\d/.test(e.target.value)) { g[k] = e.target.value.trim(); commit(); } }} /></label>
  );
  const exp = async () => {
    const t = JSON.stringify(s); setIo(t);
    try { await navigator.clipboard.writeText(t); setMsg("Sauvegarde copiée ✓"); } catch { setMsg("Copie le texte ci-dessus."); }
  };
  const imp = () => {
    const t = io.trim(); if (!t) return;
    try { const j = JSON.parse(t); if (j.decks && j.cards && j.cfg) { replace(j); setMsg("Sauvegarde restaurée ✓"); return; } } catch {}
    const cl = (x: string) => x.replace(/<br\s*\/?>/gi, "\n").trim(); let n = 0;
    t.split(/\r?\n/).forEach((line) => {
      const p = line.split("\t");
      if (p.length >= 2 && p[0].trim() && p[1].trim()) { s.cards.push({ id: s.n++, d, f: cl(p[0]), b: cl(p[1]), ty: g.ty ?? "in", t: 0, due: 0, iv: 0, ease: g.ez / 100, left: 0, lapses: 0 }); n++; }
    });
    if (n) commit();
    setMsg(n ? `${n} carte${n > 1 ? "s" : ""} importée${n > 1 ? "s" : ""} ✓` : "Rien à importer : une carte par ligne, recto puis tabulation puis verso.");
  };
  return (
    <section className="card memo-form">
      <button className="lnk" onClick={back}>‹ Paquets</button>
      <h2 className="memo-title">Réglages</h2>
      <p className="hint">Mêmes options que les réglages de paquet d'Anki.</p>
      <div className="memo-two">{num("nd", "Nouvelles cartes par jour")}{num("rd", "Révisions max par jour")}</div>
      <div className="memo-two">{steps("ls", "Étapes d'apprentissage (min)")}{steps("rs", "Étapes de réapprentissage (min)")}</div>
      <div className="memo-two">{num("gi", "Intervalle de diplôme (j)")}{num("ei", "Intervalle facile (j)")}</div>
      <div className="memo-two">
        {num("ez", "Facilité de départ (%)")}
        <label>Type des nouvelles cartes<select className="memo-in" defaultValue={g.ty ?? "in"} onChange={(e) => { g.ty = e.target.value as CardType; commit(); }}>{TY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <h2 style={{ marginTop: 18 }}>Importer ou sauvegarder</h2>
      <p className="hint">Colle des cartes (recto, tabulation, verso : l'export texte d'Anki marche) ou une sauvegarde complète.</p>
      <textarea className="memo-in" style={{ minHeight: 120 }} value={io} onChange={(e) => setIo(e.target.value)} placeholder={"chat\tcat\nchien\tdog"} />
      <div className="memo-row">
        <select className="memo-in" value={d} onChange={(e) => setD(+e.target.value)}>{s.decks.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <button className="btn ghost" onClick={exp}>Exporter</button>
        <button className="btn dark" onClick={imp}>Importer</button>
      </div>
      <p className="memo-msg" key={msg}>{msg}</p>
    </section>
  );
}
