import Link from "next/link";
import type { GameMap } from "@/lib/gamemap";
import { addDays, parseISO } from "@/lib/dates";

type Props = { today: string; start: string; totalWeeks: number; day: number; phase?: string; game: GameMap | null };

const fmt = (iso: string) => parseISO(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Big, visual journey progress: ring + level path + key numbers. */
export default function JourneyHero({ today, start, totalWeeks, day, phase, game }: Props) {
  const totalDays = Math.max(1, totalWeeks * 7);
  const started = day >= 1;
  const dayN = Math.min(totalDays, Math.max(0, day));
  const pct = started ? Math.min(1, dayN / totalDays) : 0;
  const toStart = Math.round((parseISO(start).getTime() - parseISO(today).getTime()) / 864e5);
  const finish = addDays(start, totalDays - 1);
  const levels = (game?.levels ?? []).filter((l) => l.n <= 8);
  const skills = (game?.levels ?? []).flatMap((l) => l.skills);
  const skillsDone = skills.filter((s) => s.done).length;
  const cur = game?.current ?? levels[0];
  const curPct = cur && cur.skills.length ? cur.done / cur.skills.length : 0;

  const size = 150, stroke = 12, r = (size - stroke) / 2, C = 2 * Math.PI * r;
  const shown = started ? Math.max(pct, 0.012) : 0;

  return (
    <section className="journey-hero glass" data-tilt>
      <div className="jh-ring" title={`${Math.round(pct * 100)}% of the journey`}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <linearGradient id="jhGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style={{ stopColor: "var(--accent)" }} /><stop offset="1" style={{ stopColor: "var(--accent-2)" }} />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "rgba(var(--ov), .09)" }} strokeWidth={stroke} />
          {!started && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#jhGrad)" strokeWidth={stroke} strokeDasharray="2 10" strokeLinecap="round" className="jh-wait" />}
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#jhGrad)" strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - shown)} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ring-arc" style={{ ["--C" as string]: C }} />
        </svg>
        <div className="jh-center">
          {started ? (
            <><b>{Math.round(pct * 100)}%</b><span>Day {dayN} of {totalDays}</span></>
          ) : (
            <><b className="jh-rocket">🚀</b><span>{toStart === 1 ? "Launch tomorrow" : toStart === 0 ? "Launch today" : `T-${toStart} days`}</span></>
          )}
        </div>
      </div>

      <div className="jh-main">
        <div className="jh-title">
          <span className="jh-kicker">{started ? `Week ${Math.ceil(dayN / 7)} of ${totalWeeks}${phase ? ` · ${phase}` : ""}` : "Your journey"}</span>
          <h2>{started ? <>{cur ? <>{cur.emoji} {cur.name}</> : "On the road"}</> : <>Day 1 starts {toStart === 1 ? "tomorrow" : fmt(start)}</>}</h2>
        </div>

        {levels.length > 0 && (
          <Link href="/progress" className="jh-path" aria-label="Open the game map">
            {levels.map((l, i) => {
              const p = l.skills.length ? l.done / l.skills.length : 0;
              return (
                <span key={l.n} className={`jh-node ${l.state}${l === cur ? " here" : ""}`} style={{ ["--p" as string]: p, ["--i" as string]: i }} title={`Level ${l.n} · ${l.name} · ${l.done}/${l.skills.length} skills`}>
                  <i><b>{l.emoji || l.n}</b></i>
                  {i < levels.length - 1 && <em />}
                </span>
              );
            })}
          </Link>
        )}

        <div className="jh-stats">
          <div><b>{skillsDone}<small>/{skills.length || "–"}</small></b><span>skills glowing</span></div>
          <div><b>{cur ? `${Math.round(curPct * 100)}%` : "–"}</b><span>{cur ? `of Level ${cur.n}` : "level"}</span></div>
          <div><b>{started ? Math.max(0, totalDays - dayN) : totalDays}</b><span>days to go</span></div>
          <div><b className="jh-date">{fmt(finish)}</b><span>interview-ready</span></div>
        </div>
      </div>
    </section>
  );
}
