import Link from "next/link";
import Flash from "@/components/Flash";
import FocusTimer from "@/components/FocusTimer";
import Heatmap from "@/components/Heatmap";
import MonthCalendar from "@/components/MonthCalendar";
import Objective from "@/components/Objective";
import { achievements } from "@/lib/achievements";
import { monthDays } from "@/lib/calendar";
import { config, paths } from "@/lib/config";
import { addDays, parseISO, prettyDate, todayISO } from "@/lib/dates";
import { getRoadmap } from "@/lib/roadmap";
import { renderMarkdown } from "@/lib/markdown";
import { currentWeek, getDailyTopics, getLedger, getWeeks, getWins, ledgerStats, objectiveFor, readDocs } from "@/lib/vault";
import { checkinAction, dailyTopicAction } from "./actions";

type Ev = { title?: string; date?: string; time?: string; kind?: string };

function greeting(hm: number) {
  return hm < 12 ? "Good morning" : hm < 17 ? "Good afternoon" : "Good evening";
}

export default async function Today({ searchParams }: { searchParams: Promise<{ saved?: string; m?: string }> }) {
  const { saved, m } = await searchParams;
  const today = todayISO();
  const month = /^\d{4}-\d{2}$/.test(m ?? "") ? m! : today.slice(0, 7);
  const [weeks, ledger, wins, events, inbox, topics] = await Promise.all([
    getWeeks(), getLedger(), getWins(), readDocs<Ev>(paths.events, 60), readDocs<{ kind?: string; created?: string }>(paths.inbox, 5), getDailyTopics(),
  ]);
  const topic = topics.find((t) => t.date === today) ?? [...topics].filter((t) => t.date <= today).pop() ?? topics.find((t) => t.date > today);
  const s = ledgerStats(ledger, today);
  const todayHours = s.byDay.get(today) ?? 0;
  const tomorrow = addDays(today, 1);
  const week = currentWeek(weeks, today) ?? currentWeek(weeks, tomorrow);
  const todayObj = objectiveFor(weeks, today);
  const nextObj = todayObj ? undefined : objectiveFor(weeks, tomorrow);
  const upcoming = events
    .filter((e) => String(e.data.date ?? "") >= today)
    .sort((a, b) => `${a.data.date}${a.data.time}`.localeCompare(`${b.data.date}${b.data.time}`))
    .slice(0, 4);
  const weekTarget = config.dailyTargetHours * 7;
  const [roadmap, days] = await Promise.all([getRoadmap(today), monthDays(month, weeks, s.byDay)]);
  const ach = achievements({ total: s.total, streak: s.streak, days: s.days, wins: wins.length });
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: config.timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  const daysToStart = Math.round((parseISO(roadmap.start).getTime() - parseISO(today).getTime()) / 864e5);
  const journeyPct = roadmap.totalWeeks ? Math.min(1, Math.max(0, (roadmap.day - 1) / (roadmap.totalWeeks * 7))) : 0;

  return (
    <>
      <header className="greet">
        <div>
          <div className="muted small">{prettyDate(today)}</div>
          <h1>{greeting(hour)}, <span className="grad-text">{config.ownerName}</span></h1>
          <div className="chips" style={{ marginTop: ".5rem" }}>
            {roadmap.week > 0 ? (
              <span className="chip accent">Week {roadmap.week}/{roadmap.totalWeeks} · Day {roadmap.day}</span>
            ) : (
              <span className="chip accent">🚀 Journey starts {daysToStart === 1 ? "tomorrow" : `in ${daysToStart} days`}</span>
            )}
            {roadmap.current && <span className="chip">{roadmap.current.name}</span>}
            <span className="chip">🎯 {config.goal}</span>
          </div>
        </div>
        <div style={{ minWidth: 260, flex: "0 1 340px" }}>
          <div className="row small muted" style={{ justifyContent: "space-between" }}><span style={{ flex: "none" }}>Journey</span><span style={{ flex: "none" }} className="mono">{Math.round(journeyPct * 100)}%</span></div>
          <div className="bar" style={{ marginTop: ".35rem" }}><span style={{ width: `${journeyPct * 100}%` }} /></div>
        </div>
      </header>
      <Flash msg={saved} />

      <div className="bento">
        <section className="card glow span-5">
          <div className="card-head"><h2>Focus session</h2><span className="muted small mono">{todayHours}h / {config.dailyTargetHours}h today</span></div>
          <FocusTimer today={today} targetHours={config.dailyTargetHours} />
        </section>

        <section className="card span-7">
          <div className="card-head"><h2>Today&apos;s mission</h2><Link href={`/vault?p=${encodeURIComponent(paths.weeklyObjectives)}`} className="small">Plan →</Link></div>
          {todayObj ? (
            <ul className="list mission"><Objective o={todayObj} back="/" /></ul>
          ) : nextObj ? (
            <>
              <p className="small"><span className="chip accent">🌅 Tomorrow</span> Rest tonight. Here is what Day 1 looks like:</p>
              <ul className="list mission"><Objective o={nextObj} back="/" /></ul>
            </>
          ) : (
            <p className="muted">No mission set for today in Weekly-Objectives. Add a line like <code>- [ ] **{new Date(today).toUTCString().slice(0, 3)} …**</code> or follow the roadmap: <strong>{roadmap.current?.core ?? "Python revision + DSA"}</strong></p>
          )}
          {week && (
            <details style={{ marginTop: ".75rem" }}>
              <summary className="small">{week.title} · {week.items.filter((o) => o.done).length}/{week.items.length} done</summary>
              <ul className="list" style={{ marginTop: ".5rem" }}>{week.items.filter((o) => o !== todayObj && o !== nextObj).map((o) => <Objective key={o.line} o={o} back="/" />)}</ul>
            </details>
          )}
        </section>

        <section className="card span-12">
          <div className="card-head">
            <h2>💬 Topic of the day</h2>
            {topic && <Link href={`/discuss/${topic.date}-daily-topic`} className="small">Open discussion →</Link>}
          </div>
          {topic ? (
            <div className="grid two">
              <div>
                <h3 style={{ fontSize: "1.15rem" }}>{topic.title}{topic.date !== today && <span className="muted small"> · {topic.date > today ? "starts" : "from"} {topic.date}</span>}</h3>
                <div className="prose small" dangerouslySetInnerHTML={{ __html: renderMarkdown(topic.body) }} />
              </div>
              <form action={dailyTopicAction} className="stack">
                <input type="hidden" name="date" value={topic.date} />
                <input type="hidden" name="title" value={topic.title} />
                <input type="hidden" name="body" value={topic.body} />
                <label>My take (brainstorm in your own words)<textarea name="take" placeholder="What do you think? Where would you use it? What would you ask in an interview?" /></label>
                <label>AI news I saw today<input name="news" placeholder="Model launch, paper, tool… one line + link" /></label>
                <button style={{ alignSelf: "flex-start" }}>Log to discussion</button>
              </form>
            </div>
          ) : (
            <p className="muted small">No topic yet. Your mentor posts one per day in <code>{paths.dailyTopics}</code> as <code>## YYYY-MM-DD · Title</code>.</p>
          )}
        </section>

        <div className="span-12 grid stats">
          <div className="card stat"><div className="value">{s.streak}<span style={{ fontSize: "1.1rem" }}> 🔥</span></div><div className="label">day streak</div></div>
          <div className="card stat">
            <div className="value">{Math.round(s.week * 10) / 10}<span className="muted" style={{ fontSize: "1rem" }}>/{weekTarget}h</span></div><div className="label">this week</div>
            <div className="bar" style={{ marginTop: ".5rem" }}><span style={{ width: `${Math.min(100, (s.week / weekTarget) * 100)}%` }} /></div>
          </div>
          <div className="card stat"><div className="value">{Math.round(s.total * 10) / 10}h</div><div className="label">total · {s.days} study days</div></div>
          <div className="card stat"><div className="value">{wins.length}</div><div className="label"><Link href="/wins">resume wins →</Link></div></div>
          <div className="card stat"><div className="value">L{ach.level}</div><div className="label">{ach.title}</div></div>
        </div>

        <section className="card span-7">
          <div className="card-head"><h2>Log today&apos;s session</h2></div>
          <form action={checkinAction} className="stack">
            <div className="row">
              <label>Date<input type="date" name="date" defaultValue={today} max={addDays(today, 0)} /></label>
              <label>Hours<input type="number" name="hours" step="0.25" min="0" max="24" required placeholder="e.g. 2.5" /></label>
              <label>Energy<select name="mood" defaultValue="3">{[["1", "1 · drained"], ["2", "2 · low"], ["3", "3 · ok"], ["4", "4 · good"], ["5", "5 · on fire"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            </div>
            <label>Focus / concept<input name="focus" placeholder="TTL cache, asyncio.gather, two-pointers…" /></label>
            <label>What I built or understood (own words)<textarea name="built" placeholder="Explain it like you would in an interview. Commit link?" /></label>
            <label>Blockers / questions for mentor<textarea name="blockers" style={{ minHeight: 56 }} /></label>
            <details>
              <summary className="small">⭐ Add a resume-worthy win</summary>
              <div className="stack" style={{ marginTop: ".6rem" }}>
                <label>Win (impact + proof)<input name="win" placeholder="Built TTL cache with injectable clock, 12 pytest edge cases" /></label>
                <div className="row">
                  <label>Category<select name="winCategory">{["Learning", "Project", "Certification", "Content", "Interview", "Career"].map((c) => <option key={c}>{c}</option>)}</select></label>
                  <label>Evidence link<input name="winEvidence" placeholder="Commit / post URL" /></label>
                </div>
                <label className="check"><input type="checkbox" name="winPublic" /> Show on public portfolio</label>
              </div>
            </details>
            <div className="row" style={{ alignItems: "center" }}>
              <button style={{ flex: "none" }}>Save check-in</button>
              <span className="muted small">Writes to your vault → Obsidian syncs in ≤5 min.</span>
            </div>
          </form>
        </section>

        <div className="span-5 stack" style={{ gap: "1rem" }}>
          <section className="card">
            <div className="card-head"><h2>Coming up</h2><Link href="/events" className="small">Calendar →</Link></div>
            {upcoming.length ? (
              <ul className="list">
                {upcoming.map((e) => (
                  <li key={e.path}><strong>{e.data.title ?? e.name}</strong> <span className="badge">{e.data.kind}</span><div className="muted small">{e.data.date} {e.data.time}</div></li>
                ))}
              </ul>
            ) : <p className="muted small">Nothing scheduled. <Link href="/events">Add an event</Link></p>}
          </section>
          <section className="card">
            <div className="card-head"><h2>Consistency</h2><span className="muted small">17 weeks</span></div>
            <Heatmap byDay={s.byDay} today={today} target={config.dailyTargetHours} />
          </section>
          <section className="card">
            <div className="level">
              <div className="lv">L{ach.level}</div>
              <div style={{ flex: 1 }}>
                <strong>{ach.title}</strong>
                <div className="muted small">{Math.round(ach.xpInLevel * 10) / 10} / {ach.xpForLevel}h to level {ach.level + 1}</div>
                <div className="bar" style={{ marginTop: ".35rem" }}><span style={{ width: `${(ach.xpInLevel / ach.xpForLevel) * 100}%` }} /></div>
              </div>
            </div>
            <div className="badges">
              {ach.badges.map((b) => <div key={b.name} className={`badge-tile ${b.earned ? "earned" : "locked"}`} title={b.desc}><span className="i">{b.icon}</span>{b.name}</div>)}
            </div>
          </section>
          {inbox.length > 0 && (
            <section className="card">
              <div className="card-head"><h2>Latest captures</h2><Link href="/capture" className="small">All →</Link></div>
              <ul className="list">{inbox.map((n) => <li key={n.path} className="small"><Link href={`/vault?p=${encodeURIComponent(n.path)}`}>{n.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} - /, "")}</Link> <span className="badge">{n.data.kind}</span></li>)}</ul>
            </section>
          )}
        </div>

        <section className="card span-12">
          <MonthCalendar month={month} today={today} days={days} target={config.dailyTargetHours} linkBase="/?m=" />
          <p className="muted small" style={{ marginBottom: 0 }}>Each day shows the planned topic, logged hours and events. Striped = planned but no check-in.</p>
        </section>
      </div>
    </>
  );
}
