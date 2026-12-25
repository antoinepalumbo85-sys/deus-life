"use client";
import { useEffect, useState } from "react";
import type { AgendaItem } from "@/lib/config";

type Day = { label: string; items: AgendaItem[]; holiday?: { label: string; back: string } | null };

const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const dur = (a: number, b: number) => {
  const x = b - a, h = Math.floor(x / 60), r = x % 60;
  return h ? `${h} h${r ? ` ${String(r).padStart(2, "0")}` : ""}` : `${r} min`;
};
const TINTS = [
  ["#FDEFCB", "#E0A800"], ["#E4EDFA", "#3E7BD6"], ["#E3F2E6", "#2F9E5B"], ["#FBE3DE", "#E0533D"],
  ["#EEE7F8", "#7C5BC9"], ["#F2EADF", "#9A7B55"], ["#DFF1F2", "#2A8E95"],
];
export const subjectTint = (label: string) => {
  let h = 0;
  for (const c of label.toLowerCase().replace(/[^a-z]/g, "")) h = (h * 31 + c.charCodeAt(0)) % 997;
  return TINTS[h % TINTS.length];
};
const MARK_ICON: Record<string, string> = { Lever: "☀️", "Coupure des écrans": "📵", Coucher: "🌙" };

function nowParis() {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(new Date());
}

export function DayTimeline({ days, className = "" }: { days: Day[]; className?: string }) {
  const [idx, setIdx] = useState(0);
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    setNow(nowParis());
    const id = setInterval(() => setNow(nowParis()), 30_000);
    return () => clearInterval(id);
  }, []);

  const day = days[idx];
  const isToday = idx === 0;
  const nowM = now && isToday ? m(now) : null;

  // Construit la liste : repères, blocs, temps libres et ligne « maintenant ».
  const rows: React.ReactNode[] = [];
  let cursor: number | null = null;
  let nowPlaced = nowM === null;
  const placeNow = (key: string) => {
    rows.push(<div key={`now-${key}`} className="tl-now"><span>Maintenant · {now}</span></div>);
    nowPlaced = true;
  };

  day.items.forEach((a, i) => {
    const s = m(a.time);
    const e = a.end ? m(a.end) : s;
    if (cursor !== null && s - cursor >= 40) {
      if (!nowPlaced && nowM! >= cursor && nowM! < s) {
        rows.push(<div key={`gap-a${i}`} className="tl-gap"><span>Temps libre · {dur(cursor, s)}</span></div>);
        placeNow(`g${i}`);
      } else rows.push(<div key={`gap${i}`} className={`tl-gap ${nowM !== null && s <= nowM ? "past" : ""}`}><span>Temps libre · {dur(cursor, s)}</span></div>);
    } else if (!nowPlaced && nowM! < s) placeNow(`b${i}`);

    const past = nowM !== null && e <= nowM && (a.end ? true : s < nowM);
    const live = nowM !== null && a.end && s <= nowM && nowM < e;
    if (live) nowPlaced = true;

    if (!a.end) {
      rows.push(
        <div key={i} className={`tl-mark ${past ? "past" : ""}`} style={{ animationDelay: `${i * 40}ms` }}>
          <span className="tl-t">{a.time}</span>
          <span className="tl-dot" />
          <span className="tl-pill">{MARK_ICON[a.label] ?? "•"} {a.label}</span>
        </div>,
      );
    } else {
      const [bg, accent] = a.kind === "cours" ? subjectTint(a.label) : ["", ""];
      const h = Math.max(58, Math.min(170, (e - s) * 1.05));
      const pct = live ? ((nowM! - s) / (e - s)) * 100 : 0;
      rows.push(
        <div key={i} className={`tl-row ${past ? "past" : ""}`} style={{ animationDelay: `${i * 40}ms` }}>
          <div className="tl-time"><strong>{a.time}</strong><span>{a.end}</span></div>
          <div className={`tl-block k-${a.kind} ${live ? "live" : ""} ${a.key ? "keyb" : ""}`} style={{ minHeight: h, ...(a.kind === "cours" ? { background: bg, borderLeftColor: accent } : {}) }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
              <strong className="tl-title">{a.kind === "sport" ? "🏃 " : a.kind === "travail" ? "🎯 " : ""}{a.label}</strong>
              {live ? <span className="tl-badge">En cours</span> : <span className="tl-dur">{dur(s, e)}</span>}
            </div>
            {a.detail && <p className="tl-detail">{a.detail}</p>}
            {a.key && !live && <p className="tl-detail">Séance clé de la semaine</p>}
            {live && <div className="tl-prog"><div style={{ width: `${pct}%` }} /></div>}
          </div>
        </div>,
      );
    }
    cursor = Math.max(cursor ?? 0, e);
  });
  if (!nowPlaced) placeNow("end");

  return (
    <section className={`card tl-card ${className}`}>
      <div className="tl-head">
        <h2>Planning</h2>
        <div className="seg" role="tablist">
          {days.map((d, i) => (
            <button key={d.label} role="tab" aria-selected={i === idx} className={i === idx ? "on" : ""} onClick={() => setIdx(i)}>{d.label}</button>
          ))}
        </div>
      </div>
      {day.holiday && (
        <div className="tl-holiday">
          <span style={{ fontSize: 22 }}>🎄</span>
          <div><strong>{day.holiday.label}</strong><p>Pas de cours · reprise le {new Date(day.holiday.back + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}. Routines maintenues.</p></div>
        </div>
      )}
      <div className="tl" key={idx}>{rows}</div>
    </section>
  );
}
