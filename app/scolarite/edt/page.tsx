import { AppShell } from "@/components/AppShell";
import { SchoolTabs } from "@/components/SchoolTabs";
import { WeekView } from "@/components/WeekView";
import { holidayOn, isoDate, weekTimetable } from "@/lib/config";
import { parisNow } from "@/lib/data";

export const dynamic = "force-dynamic";

const mondayOf = (d: Date) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

export default async function Edt() {
  const now = parisNow();
  const today = isoDate(now);
  const hol = holidayOn(today);
  // Semaine affichée : celle en cours, ou la semaine de la reprise pendant les vacances / le week-end.
  let ref = mondayOf(now);
  if (hol) ref = mondayOf(new Date(hol.back + "T12:00:00"));
  else if ((now.getDay() || 7) >= 6) ref = new Date(ref.getTime() + 7 * 864e5);
  const next = new Date(ref.getTime() + 7 * 864e5);
  const weeks = [ref, next].map((mon, i) => ({
    label: i === 0 ? (hol ? "Semaine de la reprise" : "Cette semaine") : "Semaine suivante",
    monday: isoDate(mon),
    days: weekTimetable(mon),
  }));

  return (
    <AppShell>
      <header className="head">
        <div><h1>Scolarité</h1><p className="sub">Emploi du temps · 2 semaines qui alternent</p></div>
      </header>
      <SchoolTabs />
      {hol && <p className="chip light" style={{ width: "fit-content" }}>🎄 {hol.label} : voici l'emploi du temps de la reprise</p>}
      <WeekView weeks={weeks} todayWd={hol ? 1 : now.getDay() || 7} todayIso={today} />
    </AppShell>
  );
}
