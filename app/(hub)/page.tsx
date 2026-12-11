import Link from "next/link";
import Flash from "@/components/Flash";
import Heatmap from "@/components/Heatmap";
import MonthCalendar from "@/components/MonthCalendar";
import Objective from "@/components/Objective";
import { achievements } from "@/lib/achievements";
import { monthDays } from "@/lib/calendar";
import { getRoadmap } from "@/lib/roadmap";
import { config, paths } from "@/lib/config";
import { addDays, prettyDate, todayISO } from "@/lib/dates";
import { currentWeek, getLedger, getWeeks, getWins, ledgerStats, objectiveFor, readDocs } from "@/lib/vault";
import { checkinAction } from "./actions";

type Ev = { title?: string; date?: string; time?: string; kind?: string };

export default async function Today({ searchParams }: { searchParams: Promise<{ saved?: string; m?: string }> }) {
  const { saved, m } = await searchParams;
  const today = todayISO();
  const month = /^\d{4}-\d{2}$/.test(m ?? "") ? m! : today.slice(0, 7);
  const [weeks, ledger, wins, events, inbox] = await Promise.all([
    getWeeks(), getLedger(), getWins(), readDocs<Ev>(paths.events, 60), readDocs<{ kind?: string; created?: string }>(paths.inbox, 5),
  ]);
  const s = ledgerStats(ledger, today);
  const todayHours = s.byDay.get(today) ?? 0;
  const week = currentWeek(weeks, today);
  const todayObj = objectiveFor(weeks, today);
  const upcoming = events
    .filter((e) => String(e.data.date ?? "") >= today)
    .sort((a, b) => `${a.data.date}${a.data.time}`.localeCompare(`${b.data.date}${b.data.time}`))
    .slice(0, 4);
  const weekTarget = config.dailyTargetHours * 7;
  const [roadmap, days] = await Promise.all([getRoadmap(today), monthDays(month, weeks, s.byDay)]);
  const ach = achievements({ total: s.total, streak: s.streak, days: s.days, wins: wins.length });
  const pct = Math.min(1, todayHours / config.dailyTargetHours);

  return (
    <>
      <section className="hero">
        <div>
          <div className="sub small">{prettyDate(today)}</div>
          <h1>{todayHours >= config.dailyTargetHours ? `Target hit, ${config.ownerName}! 🎯` : todayHours > 0 ? `Keep going, ${config.ownerName} 💪` : `Let's build, ${config.ownerName} 🚀`}</h1>
          <div className="sub">
            {roadmap.week > 0 ? <>Week {roadmap.week} of {roadmap.totalWeeks || "?"} · Day {roadmap.day}{roadmap.current && <> · {roadmap.current.name}: {roadmap.current.core}</>}</> : "Journey starts soon"}
          </div>
          <span className="goal">🎯 {config.goal}</span>
        </div>
        <div className="ring" style={{ background: `conic-gradient(#fff ${pct * 360}deg, rgba(255,255,255,.25) 0)` }}>
          <div className="ring" style={{ width: 86, height: 86, background: "#5b21b6" }}>
            <div>{todayHours}h<span>of {config.dailyTargetHours}h today</span></div>
          </div>
        </div>
      </section>
      <Flash msg={saved} />

      <div className="grid stats" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><div className="value">{todayHours}h</div><div className="label">today of {config.dailyTargetHours}h</div></div>
        <div className="card stat"><div className="value">{s.streak}🔥</div><div className="label">day streak</div></div>
        <div className="card stat">
          <div className="value">{Math.round(s.week * 10) / 10}h</div><div className="label">this week of {weekTarget}h</div>
          <div className="bar" style={{ marginTop: ".4rem" }}><span style={{ width: `${Math.min(100, (s.week / weekTarget) * 100)}%` }} /></div>
        </div>
        <div className="card stat"><div className="value">{Math.round(s.total * 10) / 10}h</div><div className="label">total · {s.days} days</div></div>
        <div className="card stat"><div className="value">{wins.length}</div><div className="label"><Link href="/wins">resume wins</Link></div></div>
      </div>

      <section className="card" style={{ marginBottom: "1rem" }}>
        <MonthCalendar month={month} today={today} days={days} target={config.dailyTargetHours} linkBase="/?m=" />
        <p className="muted small">Each day shows your planned topic, logged hours and events. Striped days are planned days with no check-in.</p>
      </section>
      <div className="grid two">
        <section className="card">
          <h2>Today&apos;s mission</h2>
          {todayObj ? (
            <ul className="list"><Objective o={todayObj} back="/" /></ul>
          ) : (
            <p className="muted">No objective for {today} in Weekly-Objectives. <Link href="/vault?p=00-Dashboard/Weekly-Objectives.md">Open plan</Link></p>
          )}
          {week && (
            <>
              <h3 style={{ marginTop: "1rem" }}>{week.title}</h3>
              <ul className="list">{week.items.filter((o) => o !== todayObj).map((o) => <Objective key={o.line} o={o} back="/" />)}</ul>
            </>
          )}
        </section>

        <section className="card">
          <h2>Daily check-in</h2>
          <form action={checkinAction} className="stack">
            <div className="row">
              <label>Date<input type="date" name="date" defaultValue={today} max={addDays(today, 0)} /></label>
              <label>Hours<input type="number" name="hours" step="0.25" min="0" max="24" required placeholder="e.g. 2.5" /></label>
              <label>Energy (1-5)<select name="mood" defaultValue="3">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
            </div>
            <label>Focus / concept<input name="focus" placeholder="TTL cache, asyncio.gather…" /></label>
            <label>Built / learned (in your own words)<textarea name="built" placeholder="What did you build or understand today? Commit link?" /></label>
            <label>Blockers / questions for mentor<textarea name="blockers" style={{ minHeight: 60 }} /></label>
            <details>
              <summary className="small">⭐ Add a resume-worthy win</summary>
              <div className="stack" style={{ marginTop: ".6rem" }}>
                <label>Win (impact)<input name="win" placeholder="Built TTL cache with injectable clock, 12 pytest edge cases, 100% pass" /></label>
                <div className="row">
                  <label>Category<select name="winCategory">{["Learning", "Project", "Certification", "Content", "Interview", "Career"].map((c) => <option key={c}>{c}</option>)}</select></label>
                  <label>Evidence link<input name="winEvidence" placeholder="GitHub commit / post URL" /></label>
                </div>
                <label className="check"><input type="checkbox" name="winPublic" /> Show on public portfolio</label>
              </div>
            </details>
            <button>Save check-in</button>
            <p className="muted small">Saves to {paths.ledger} and today&apos;s note in {paths.dailyLogs}/.</p>
          </form>
        </section>

        <section className="card">
          <div className="level">
            <div className="lv">L{ach.level}</div>
            <div style={{ flex: 1 }}>
              <strong>{ach.title}</strong>
              <div className="muted small">{Math.round(ach.xpInLevel * 10) / 10} / {ach.xpForLevel} hours to level {ach.level + 1}</div>
              <div className="bar"><span style={{ width: `${(ach.xpInLevel / ach.xpForLevel) * 100}%` }} /></div>
            </div>
          </div>
          <div className="badges">
            {ach.badges.map((b) => <div key={b.name} className={`badge-tile ${b.earned ? "" : "locked"}`} title={b.desc}><span className="i">{b.icon}</span>{b.name}</div>)}
          </div>
        </section>

        <section className="card">
          <h2>Consistency</h2>
          <Heatmap byDay={s.byDay} today={today} target={config.dailyTargetHours} />
          <p className="muted small">Darker = closer to your {config.dailyTargetHours}h target. Last 17 weeks.</p>
        </section>

        <section className="card">
          <h2>Coming up</h2>
          {upcoming.length ? (
            <ul className="list">
              {upcoming.map((e) => (
                <li key={e.path}><strong>{e.data.title ?? e.name}</strong> <span className="badge">{e.data.kind}</span><div className="muted small">{e.data.date} {e.data.time}</div></li>
              ))}
            </ul>
          ) : <p className="muted">Nothing scheduled. <Link href="/events">Add an event</Link></p>}
          <h3 style={{ marginTop: "1rem" }}>Latest captures</h3>
          {inbox.length ? (
            <ul className="list">{inbox.map((n) => <li key={n.path}><Link href={`/vault?p=${encodeURIComponent(n.path)}`}>{n.name}</Link> <span className="badge">{n.data.kind}</span></li>)}</ul>
          ) : <p className="muted"><Link href="/capture">Capture a note or idea</Link></p>}
        </section>
      </div>
    </>
  );
}
