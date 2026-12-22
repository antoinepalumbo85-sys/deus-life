"use client";
import { useState } from "react";
import type { Slot } from "@/lib/config";
import { subjectTint } from "./DayTimeline";

type Week = { label: string; monday: string; days: Record<number, Slot[]> };
const DAYS = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const START = 8 * 60, END = 18 * 60, PX = 58; // px par heure
const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function WeekView({ weeks, todayWd, todayIso }: { weeks: Week[]; todayWd: number; todayIso: string }) {
  const [w, setW] = useState(0);
  const [day, setDay] = useState(todayWd >= 1 && todayWd <= 5 ? todayWd : 1);
  const week = weeks[w];
  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, i) => 8 + i);
  const dateOf = (wd: number) => {
    const d = new Date(week.monday + "T12:00:00");
    d.setDate(d.getDate() + wd - 1);
    return d;
  };
  const total = (wd: number) => (week.days[wd] ?? []).reduce((a, s) => a + m(s.end) - m(s.start), 0) / 60;

  return (
    <section className="card">
      <div className="tl-head">
        <div><h2>{week.label}</h2><p className="hint">Semaine du {new Date(week.monday + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p></div>
        <div className="seg" role="tablist">
          {weeks.map((x, i) => <button key={x.monday} role="tab" aria-selected={i === w} className={i === w ? "on" : ""} onClick={() => setW(i)}>Sem. du {new Date(x.monday + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</button>)}
        </div>
      </div>
      <div className="daypills" role="tablist">
        {[1, 2, 3, 4, 5].map((wd) => {
          const d = dateOf(wd);
          const iso = d.toISOString().slice(0, 10);
          return (
            <button key={wd} role="tab" aria-selected={day === wd} className={`${day === wd ? "on" : ""} ${iso === todayIso ? "today" : ""}`} onClick={() => setDay(wd)}>
              <span>{DAYS[wd].slice(0, 3)}</span><strong>{d.getDate()}</strong>
            </button>
          );
        })}
      </div>
      <div className="wk" key={`${w}`}>
        <div className="wk-hours" style={{ height: ((END - START) / 60) * PX }}>
          {hours.map((h) => <span key={h} style={{ top: (h - 8) * PX }}>{h}h</span>)}
        </div>
        {[1, 2, 3, 4, 5].map((wd) => (
          <div key={wd} className={`wk-col ${day === wd ? "sel" : ""}`}>
            <p className="wk-day">{DAYS[wd]} <span>{dateOf(wd).getDate()}</span><em>{total(wd) ? `${total(wd).toLocaleString("fr-FR")} h` : "libre"}</em></p>
            <div className="wk-grid" style={{ height: ((END - START) / 60) * PX }}>
              {hours.map((h) => <i key={h} style={{ top: (h - 8) * PX }} />)}
              {wd === 3 && <div className="wk-free" style={{ top: (12 - 8) * PX, height: 6 * PX }}>Après-midi libre</div>}
              {(week.days[wd] ?? []).map((s, i) => {
                const [bg, accent] = subjectTint(s.label);
                return (
                  <div key={i} className="wk-slot" style={{ top: ((m(s.start) - START) / 60) * PX, height: ((m(s.end) - m(s.start)) / 60) * PX - 4, background: bg, borderLeftColor: accent, animationDelay: `${(wd * 4 + i) * 25}ms` }}>
                    <strong>{s.label}</strong>
                    <span>{s.start} – {s.end}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
