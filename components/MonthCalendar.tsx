import Link from "next/link";
import { addDays, parseISO } from "@/lib/dates";

export type DayInfo = { hours?: number; objective?: string; objectiveDone?: boolean; events?: { title: string; kind?: string; time?: string }[] };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Month grid: study-hours heat, the planned topic for each day, and events. */
export default function MonthCalendar({ month, today, days, target, linkBase }: { month: string; today: string; days: Record<string, DayInfo>; target: number; linkBase: string }) {
  const first = `${month}-01`;
  const d0 = parseISO(first);
  const gridStart = addDays(first, -d0.getUTCDay());
  const prev = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 1)).toISOString().slice(0, 7);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(gridStart, i);
    if (i === 35 && d.slice(0, 7) !== month) break;
    const info = days[d] ?? {};
    const h = info.hours ?? 0;
    const lvl = h <= 0 ? 0 : h < target * 0.34 ? 1 : h < target * 0.67 ? 2 : h < target ? 3 : 4;
    cells.push(
      <div key={d} className={`cal-day ${info.events?.length ? "has-event" : ""} ${d.slice(0, 7) !== month ? "out" : ""} ${d === today ? "today" : ""} ${d < today && h === 0 && info.objective ? "missed" : ""}`}>
        <div className="cal-top">
          <span className="cal-num">{Number(d.slice(8))}</span>
          {h > 0 && <span className={`cal-hours h${lvl}`}>{h}h</span>}
        </div>
        {info.objective && <div className={`cal-topic ${info.objectiveDone ? "done" : ""}`} title={info.objective}>{info.objectiveDone ? "✓ " : ""}{info.objective}</div>}
        {info.events?.map((e, j) => <div key={j} className={`cal-event k-${e.kind ?? "other"}`} title={`${e.time ?? ""} ${e.title}`}>{e.time && <b>{e.time} </b>}{e.title}</div>)}
      </div>,
    );
  }
  const [y, m] = month.split("-").map(Number);
  return (
    <div className="calendar">
      <div className="cal-head">
        <Link href={`${linkBase}${prev}`} className="button small ghost-link">‹</Link>
        <h3>{MONTHS[m - 1]} {y}</h3>
        <Link href={`${linkBase}${next}`} className="button small ghost-link">›</Link>
      </div>
      <div className="cal-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => <div key={w} className="cal-wd">{w}</div>)}
        {cells}
      </div>
    </div>
  );
}
