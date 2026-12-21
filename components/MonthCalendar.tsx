import Link from "next/link";
import { addDays, parseISO } from "@/lib/dates";
import { dayTheme } from "@/lib/daytheme";

export type DayInfo = { hours?: number; objective?: string; raw?: string; dayN?: number; objectiveDone?: boolean; objectiveMissed?: boolean; autoDone?: boolean; events?: { title: string; kind?: string; time?: string }[] };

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
    const th = info.raw ? dayTheme(info.raw) : null;
    const col = i % 7, row = Math.floor(i / 7);
    const out = d.slice(0, 7) !== month;
    const pct = Math.min(1, h / target);
    cells.push(
      <div key={d} tabIndex={out ? -1 : 0} style={th ? { ["--h" as string]: th.hue } : undefined}
        className={`cal-day ${th ? `themed k-${th.kind.toLowerCase()}` : ""} ${info.events?.length ? "has-event" : ""} ${out ? "out" : ""} ${d === today ? "today" : ""} ${d < today ? "past" : ""} ${info.objectiveDone ? "done" : ""} ${info.objectiveMissed || (d < today && h === 0 && info.objective && !info.objectiveDone) ? "missed" : ""} ${info.objectiveMissed ? "x-missed" : ""} ${col < 2 ? "pl" : col > 4 ? "pr" : ""} ${row > 2 ? "pu" : ""}`}>
        <div className="cal-top">
          <span className="cal-num">{Number(d.slice(8))}</span>
          {info.dayN ? <span className="cal-dn">D{info.dayN}</span> : null}
          {h > 0 && <span className={`cal-hours h${lvl}`} style={{ ["--p" as string]: pct }}>{h}h</span>}
        </div>
        {th && (
          <div className="cal-body">
            <span className="cal-emoji" aria-hidden>{info.objectiveDone ? "✅" : th.emoji}</span>
            <span className="cal-title">{th.title}</span>
            {th.badges.length > 0 && <span className="cal-badges">{th.badges.join("")}</span>}
          </div>
        )}
        {!th && info.objective && <div className={`cal-topic ${info.objectiveDone ? "done" : ""}`}>{info.objective}</div>}
        {info.events?.map((e, j) => <div key={j} className={`cal-event k-${e.kind ?? "other"}`}>{e.time && <b>{e.time} </b>}{e.title}</div>)}
        {(th || info.events?.length || h > 0) && !out && (
          <div className="cal-pop" role="tooltip">
            <div className="cp-head">
              <span className="cp-emoji">{th?.emoji ?? "📅"}</span>
              <div>
                <div className="cp-date">{parseISO(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}{info.dayN ? ` · Day ${info.dayN}` : ""}</div>
                <b>{th?.title ?? "Free day"}</b>
              </div>
            </div>
            {th && <ul className="cp-parts">{th.parts.map((p, k) => <li key={k} style={{ ["--k" as string]: k }}><span>{p.icon}</span>{p.text}</li>)}</ul>}
            {info.events?.map((e, j) => <div key={j} className="cp-ev">📌 {e.time && <b>{e.time} </b>}{e.title}</div>)}
            <div className="cp-foot">
              <span className="cp-bar"><i style={{ width: `${pct * 100}%` }} /></span>
              <span>{h ? `${h}h of ${target}h` : d > today ? "Upcoming" : d === today ? "Today" : "No hours logged"}{info.objectiveDone ? " · done ✓" : info.objectiveMissed ? " · missed ❌ (plan shifted)" : ""}</span>
            </div>
          </div>
        )}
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
