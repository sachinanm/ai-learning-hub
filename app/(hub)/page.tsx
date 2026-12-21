import Link from "next/link";
import Flash from "@/components/Flash";
import FocusTimer from "@/components/FocusTimer";
import Heatmap from "@/components/Heatmap";
import MonthCalendar from "@/components/MonthCalendar";
import Objective from "@/components/Objective";
import MissionTiles from "@/components/MissionTiles";
import JourneyHero from "@/components/JourneyHero";
import Ring from "@/components/Ring";
import { achievements } from "@/lib/achievements";
import { monthDays } from "@/lib/calendar";
import { buildSchedule } from "@/lib/schedule";
import { config, paths } from "@/lib/config";
import { addDays, objectiveKey, parseISO, prettyDate, todayISO } from "@/lib/dates";
import { getRoadmap } from "@/lib/roadmap";
import { getGameMap } from "@/lib/gamemap";
import { renderMarkdown } from "@/lib/markdown";
import { currentWeek, getDailyTopics, getLedger, getWeeks, getWins, ledgerStats, readDocs } from "@/lib/vault";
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
  // Live schedule: logged days auto-crossed, unlogged past days missed, the rest of the plan slides forward.
  const sched = buildSchedule(weeks, s.byDay, today);
  const todaySlot = sched.slots.get(today);
  const todayObj = todaySlot?.state === "today" ? todaySlot.o : undefined;
  const missedToday = todaySlot?.state === "missed" ? todaySlot : undefined;
  const nextObj = todayObj ? undefined : sched.slots.get(tomorrow)?.o;
  const upcoming = events
    .filter((e) => String(e.data.date ?? "") >= today)
    .sort((a, b) => `${a.data.date}${a.data.time}`.localeCompare(`${b.data.date}${b.data.time}`))
    .slice(0, 4);
  const weekTarget = config.dailyTargetHours * 7;
  const [roadmap, days, game] = await Promise.all([getRoadmap(today), monthDays(month, weeks, s.byDay), getGameMap(today)]);
  const ach = achievements({ total: s.total, streak: s.streak, days: s.days, wins: wins.length });
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: config.timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  const daysToStart = Math.round((parseISO(roadmap.start).getTime() - parseISO(today).getTime()) / 864e5);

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
          </div>
        </div>
      </header>
      <Flash msg={saved} />
      <JourneyHero today={today} start={roadmap.start} totalWeeks={roadmap.totalWeeks || 24} day={roadmap.day} phase={roadmap.current?.name} game={game} />

      <div className="bento">
        <section className="card glow span-5">
          <div className="card-head"><h2>Focus session</h2><span className="muted small mono">{todayHours}h / {config.dailyTargetHours}h today</span></div>
          <FocusTimer today={today} targetHours={config.dailyTargetHours} loggedHours={todayHours} />
        </section>

        <section className="card span-7">
          <div className="card-head"><h2>Today&apos;s mission</h2><Link href={`/vault?p=${encodeURIComponent(paths.weeklyObjectives)}`} className="small">Plan →</Link></div>
          {!missedToday && sched.missedRecent.length > 0 && sched.shift > 0 && <div className="missed-banner soft"><span className="mx">↻</span><div><b>Plan auto-shifted +{sched.shift} day{sched.shift > 1 ? "s" : ""}</b><div className="muted small">No hours logged on {sched.missedRecent.slice(-4).map((d) => objectiveKey(d).slice(0, 3)).join(", ")}, so those are crossed ❌ and your plan picks up where you left off.</div></div></div>}
          {missedToday && <div className="missed-banner"><span className="mx">✕</span><div><b>Today is marked missed</b><div className="muted small">No worries. The plan shifted by a day, so pick up tomorrow&apos;s mission below.</div></div></div>}
          {todayObj && !todayObj.missed ? (
            <MissionTiles o={todayObj} back="/" when={objectiveKey(today)} />
          ) : nextObj ? (
            <MissionTiles o={nextObj} back="/" when={objectiveKey(tomorrow)} label={missedToday ? "🌅 TOMORROW · back on track" : "🌅 TOMORROW · rest tonight"} />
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
            <>
              <p className="topic-hero">{topic.title}{topic.date !== today && <span className="muted small" style={{ fontWeight: 500 }}> · {topic.date > today ? "starts" : "from"} {topic.date.slice(5)}</span>}</p>
              <div className="topic-pills">
                {topic.body.split(/\r?\n/).map((l) => l.match(/^\s*[-*]\s+\*\*([^*]+?):?\*\*:?\s*(.*)$/)).filter(Boolean).map((mm, i) => (
                  <div key={i} className="topic-pill" style={{ ["--i" as string]: i }}>
                    <b>{/watch|read/i.test(mm![1]) ? "📺 " : /discuss/i.test(mm![1]) ? "🗣️ " : /log/i.test(mm![1]) ? "📝 " : "✦ "}{mm![1]}</b>
                    <span dangerouslySetInnerHTML={{ __html: renderMarkdown(mm![2]).replace(/^<p>|<\/p>\s*$/g, "") }} />
                  </div>
                ))}
              </div>
              <details className="fold" style={{ marginTop: ".9rem" }}>
                <summary>✍️ Log my take + AI news</summary>
                <form action={dailyTopicAction} className="stack">
                  <input type="hidden" name="date" value={topic.date} />
                  <input type="hidden" name="title" value={topic.title} />
                  <input type="hidden" name="body" value={topic.body} />
                  <label>My take (own words)<textarea name="take" placeholder="What do you think? Where would you use it? Interview angle?" /></label>
                  <label>AI news I saw today<input name="news" placeholder="One line + link" /></label>
                  <button style={{ alignSelf: "flex-start" }}>Log to discussion</button>
                </form>
              </details>
            </>
          ) : (
            <p className="muted small">No topic yet. Your mentor posts one per day in <code>{paths.dailyTopics}</code> as <code>## YYYY-MM-DD · Title</code>.</p>
          )}
        </section>

        <section className="card span-12">
          <div className="ring-stats">
            <div className="ring-stat"><Ring value={Math.min(1, s.streak / 7)} size={58} label={s.streak} hue={20} /><div><div className="big">🔥 Streak</div><div className="label">days in a row</div></div></div>
            <div className="ring-stat"><Ring value={Math.min(1, s.week / weekTarget)} size={58} label={Math.round(s.week * 10) / 10} /><div><div className="big">This week</div><div className="label">of {weekTarget}h</div></div></div>
            <div className="ring-stat"><Ring value={Math.min(1, todayHours / config.dailyTargetHours)} size={58} label={todayHours} hue={160} /><div><div className="big">Today</div><div className="label">of {config.dailyTargetHours}h</div></div></div>
            <div className="ring-stat"><Ring value={ach.xpInLevel / ach.xpForLevel} size={58} label={`L${ach.level}`} hue={265} /><div><div className="big">{ach.title}</div><div className="label">{Math.round(s.total * 10) / 10}h total</div></div></div>
            <Link href="/wins" className="ring-stat" style={{ color: "inherit" }}><Ring value={Math.min(1, wins.length / 10)} size={58} label={wins.length} hue={48} /><div><div className="big">Wins</div><div className="label">resume log →</div></div></Link>
          </div>
        </section>

        <section className="card span-7">
          <div className="card-head"><h2>Log today&apos;s session</h2></div>
          <details className="fold">
          <summary>➕ Log a session</summary>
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
          </details>
          <div className="card-head" style={{ marginTop: "1.5rem" }}><h2>Consistency</h2><span className="muted small">17 weeks</span></div>
          <Heatmap byDay={s.byDay} today={today} target={config.dailyTargetHours} />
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
