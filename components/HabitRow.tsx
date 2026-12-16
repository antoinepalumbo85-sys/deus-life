type Habit = { name: string; how: string; marks: boolean[]; done: number; total: number };

export function HabitRow({ h, showHow = false }: { h: Habit; showHow?: boolean }) {
  return (
    <div className="habit">
      <div className="n">
        {h.name}
        {showHow && <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 500 }}>{h.how}</p>}
      </div>
      <span style={{ fontSize: 12, color: "var(--muted)" }}>{h.done}/{h.total}</span>
      <span className="marks" aria-label={`${h.done} jours réussis sur ${h.total}`}>
        {h.marks.map((m, i) => <i key={i} className={m ? "on" : ""} />)}
      </span>
    </div>
  );
}
