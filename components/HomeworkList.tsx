"use client";
import { useState } from "react";
import type { HomeworkDetail } from "@/lib/ecoledirecte";
import { subjectTint } from "./DayTimeline";

const dayLabel = (iso: string, today: string) => {
  const diff = Math.round((Date.parse(iso) - Date.parse(today)) / 864e5);
  const base = new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const rel = diff === 0 ? "Aujourd'hui" : diff === 1 ? "Demain" : diff > 1 ? `Dans ${diff} jours` : "";
  return { base: base.charAt(0).toUpperCase() + base.slice(1), rel };
};

export function HomeworkList({ items, today }: { items: HomeworkDetail[]; today: string }) {
  const [list, setList] = useState(items);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const dates = [...new Set(list.map((h) => h.date))].sort();
  const todo = list.filter((h) => !h.done).length;
  const tests = list.filter((h) => h.isTest && !h.done).length;

  async function toggle(h: HomeworkDetail) {
    setErr("");
    setList((l) => l.map((x) => (x.id === h.id ? { ...x, done: !h.done } : x)));
    const r = await fetch("/api/ed/devoir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: h.id, done: !h.done }) });
    if (!r.ok) {
      setList((l) => l.map((x) => (x.id === h.id ? { ...x, done: h.done } : x)));
      setErr((await r.json().catch(() => ({}))).error ?? "ÉcoleDirecte n'a pas pris la modification.");
    }
  }

  async function share() {
    const text = dates.map((date) => {
      const { base } = dayLabel(date, today);
      const lines = list.filter((h) => h.date === date).map((h) => `${h.done ? "✓" : "•"} ${h.subject}${h.isTest ? " (CONTRÔLE)" : ""}${h.content ? ` : ${h.content.replace(/\n+/g, " ")}` : ""}`);
      return `${base}\n${lines.join("\n")}`;
    }).join("\n\n");
    try {
      if (navigator.share) await navigator.share({ title: "Mes devoirs", text });
      else { await navigator.clipboard.writeText(text); setErr("Liste copiée ✓"); }
    } catch {}
  }

  if (!list.length) return <section className="card"><p className="empty">Aucun devoir à venir sur ÉcoleDirecte. 🎉</p></section>;

  return (
    <>
      <div className="row">
        <div className="tile yellow f1" style={{ display: "flex", alignItems: "baseline", gap: 10 }}><strong style={{ fontSize: 40 }}>{todo}</strong><span style={{ fontWeight: 700 }}>à faire</span></div>
        <div className="tile f1" style={{ display: "flex", alignItems: "baseline", gap: 10, background: "#fff" }}><strong style={{ fontSize: 40, color: "var(--coral)" }}>{tests}</strong><span style={{ fontWeight: 700 }}>contrôle{tests > 1 ? "s" : ""} prévu{tests > 1 ? "s" : ""}</span></div>
      </div>
      <button className="btn dark" style={{ width: "fit-content" }} onClick={share}>Partager / copier la liste</button>
      {err && <p className="err">{err}</p>}
      {dates.map((date) => {
        const { base, rel } = dayLabel(date, today);
        const dayItems = list.filter((h) => h.date === date);
        return (
          <section key={date} className="card hw-day">
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
              <h2>{base}</h2>{rel && <span className="hint">{rel}</span>}
              <span className="hint" style={{ marginLeft: "auto" }}>{dayItems.filter((h) => h.done).length}/{dayItems.length}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {dayItems.map((h) => {
                const [bg, accent] = subjectTint(h.subject);
                const isOpen = open === h.id;
                return (
                  <div key={h.id} className={`hw ${h.done ? "done" : ""}`} style={{ background: bg, borderLeftColor: accent }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <button className={`check ${h.done ? "on" : ""}`} aria-label={h.done ? "Marquer à faire" : "Marquer fait"} aria-pressed={h.done} onClick={() => toggle(h)}>{h.done ? "✓" : ""}</button>
                      <button className="hw-main" onClick={() => setOpen(isOpen ? null : h.id)} aria-expanded={isOpen}>
                        <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <strong style={{ textTransform: "capitalize" }}>{h.subject.toLowerCase()}</strong>
                          {h.isTest && <span className="tl-badge">Contrôle</span>}
                        </span>
                        {h.content && <span className={`hw-text ${isOpen ? "open" : ""}`}>{h.content}</span>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
