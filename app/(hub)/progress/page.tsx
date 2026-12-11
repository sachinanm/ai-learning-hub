import Link from "next/link";
import { paths } from "@/lib/config";
import { parseTables, plain, type Table } from "@/lib/markdown";
import { readFile } from "@/lib/store";
import { getWeeks } from "@/lib/vault";
import { CURRICULUM, getRoadmap } from "@/lib/roadmap";
import { getGameMap, hueOf, type Level } from "@/lib/gamemap";
import { toggleSkillAction } from "@/app/(hub)/actions";
import Radar from "@/components/Radar";
import Ring from "@/components/Ring";
import Flash from "@/components/Flash";
function status(s: string) {
  const t = plain(s);
  const cls = /✅|done|complete|passed/i.test(t) ? "good" : /🟡|progress|intermediate/i.test(t) ? "warn" : "";
  return <span className={`badge ${cls}`}>{t.replace(/^[⬜🟡✅🟢🔴]\s*/u, "") || "—"}</span>;
}

function SimpleTable({ t, statusCols = [] }: { t: Table; statusCols?: number[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{t.headers.map((h, i) => <th key={i}>{plain(h)}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{statusCols.includes(j) ? status(c) : plain(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}


const md = (iso: string) => (iso ? new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }) : "");

function LevelNode({ l, active, i }: { l: Level; active: boolean; i: number }) {
  const pct = l.skills.length ? l.done / l.skills.length : 0;
  return (
    <Link href={`/progress?level=${l.n}#level`} scroll={false} className={`lv-node ${l.state} ${active ? "active" : ""}`} style={{ ["--i" as string]: i }}>
      <div className="lv-orb">
        <Ring value={pct} size={78} stroke={5} />
        <span className="lv-emoji">{l.state === "locked" && !active ? "🔒" : l.emoji || "⭐"}</span>
      </div>
      <div className="lv-meta">
        <span className="lv-num">LV {l.n}</span>
        <b>{l.name}</b>
        <span className="muted mono">{l.fromWeek ? `W${l.fromWeek}${l.toWeek !== l.fromWeek ? `–${l.toWeek}` : ""}` : ""} · {md(l.start)}</span>
      </div>
    </Link>
  );
}

export default async function Progress({ searchParams }: { searchParams: Promise<{ level?: string; saved?: string }> }) {
  const sp = await searchParams;
  const [game, roadmap] = await Promise.all([getGameMap(), getRoadmap()]);

  if (!game || !game.levels.length) {
    return (
      <>
        <div className="page-head"><div><h1>Roadmap</h1><p className="muted">The game map appears once <code>01-Master-Roadmap/Game-Map.md</code> exists in the vault.</p></div></div>
        <section className="card" style={{ marginBottom: "1rem" }}>
          <h2>Roadmap · week {roadmap.week} of {roadmap.totalWeeks}</h2>
          <div className="roadmap">
            {roadmap.phases.map((p) => (
              <div key={p.name} className={`ph ${roadmap.week > p.toWeek ? "past" : roadmap.current === p ? "now" : ""}`}>
                <b>{p.name}</b><span className="muted">W{p.fromWeek}–{p.toWeek}</span><div>{p.core}</div>
              </div>
            ))}
          </div>
          <p className="small"><Link href={`/vault?p=${encodeURIComponent(CURRICULUM)}`}>Open the plan →</Link></p>
        </section>
        <Details />
      </>
    );
  }

  const sel = game.levels.find((l) => String(l.n) === sp.level) ?? game.current ?? game.levels[0];
  const all = game.levels.flatMap((l) => l.skills);
  const doneAll = all.filter((s) => s.done).length;
  const xp = doneAll * 100 + game.levels.filter((l) => l.state === "cleared").length * 500;
  const cleared = game.levels.filter((l) => l.state === "cleared").length;
  const daysToStart = game.day <= 0 ? 1 - game.day : 0;
  const stars = sel.skills.filter((s) => s.star);
  const starsDone = stars.every((s) => s.done);
  const groups = [...new Set(sel.skills.map((s) => s.area))];

  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">{daysToStart ? `QUEST STARTS IN ${daysToStart} DAY${daysToStart > 1 ? "S" : ""}` : `WEEK ${game.week} · DAY ${game.day}`}</div>
          <h1><span className="grad-text">Level {game.current?.n ?? 1}</span> · {game.current?.name}</h1>
          <div className="chips">
            <span className="chip accent">⚡ {xp.toLocaleString("en-IN")} XP</span>
            <span className="chip">🧩 {doneAll}/{all.length} skills</span>
            <span className="chip">🏆 {cleared}/{game.levels.length} levels</span>
          </div>
        </div>
        <Ring value={all.length ? doneAll / all.length : 0} size={110} stroke={9} label={`${Math.round((all.length ? doneAll / all.length : 0) * 100)}%`} />
      </header>

      <Flash msg={sp.saved} />
      <section className="map-track" aria-label="Level map">
        <div className="map-path">
          {game.levels.map((l, i) => <LevelNode key={l.n} l={l} i={i} active={l === sel} />)}
        </div>
      </section>

      <div className="bento" id="level">
        <section className="card glow span-8 level-card" style={{ ["--h" as string]: hueOf(sel.skills[0]?.area ?? "") }}>
          <div className="level-top">
            <div className="level-emoji">{sel.emoji || "⭐"}</div>
            <div style={{ flex: 1 }}>
              <div className="muted small mono">LEVEL {sel.n} · {md(sel.start)} → {md(sel.end)}</div>
              <h3 className="level-name">{sel.name}</h3>
              {sel.goal && <div className="muted">{sel.goal}</div>}
            </div>
            <Ring value={sel.skills.length ? sel.done / sel.skills.length : 0} size={70} stroke={6} label={`${sel.done}/${sel.skills.length}`} />
          </div>
          {stars.length > 0 && (
            <p className="small muted" style={{ margin: ".75rem 0 .25rem" }}>
              ★ Unlock first: {stars.map((s) => s.name).join(" · ")} {starsDone && <span className="chip good">unlocked</span>}
            </p>
          )}
          {groups.map((g) => (
            <div key={g} className="skill-group">
              <div className="skill-area" style={{ ["--h" as string]: hueOf(g) }}>{g}</div>
              <div className="skill-grid">
                {sel.skills.filter((s) => s.area === g).map((s, i) => (
                  <form key={s.line} action={toggleSkillAction} className={`skill ${s.done ? "done" : ""} ${s.star ? "star" : ""}`} style={{ ["--h" as string]: hueOf(s.area), ["--i" as string]: i }}>
                    <input type="hidden" name="line" value={s.line} />
                    <input type="hidden" name="raw" value={s.raw} />
                    <input type="hidden" name="level" value={sel.n} />
                    <button title={s.note || s.name} aria-label={`${s.done ? "Unmark" : "Mark"} ${s.name}`}>
                      <span className="skill-check">{s.done ? "✓" : s.star ? "★" : ""}</span>
                      <span className="skill-name">{s.name}</span>
                      {s.ex && <span className="skill-ex" aria-hidden>🏋️</span>}
                      {(s.note || s.ex) && <span className="skill-tip">{s.note}{s.ex && <><br /><b>🏋️ Practice:</b> {s.ex}</>}</span>}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          ))}
        </section>

        <div className="span-4 stack">
          {sel.boss && (
            <section className={`card boss ${sel.state === "cleared" ? "beaten" : ""}`}>
              <div className="boss-icon">{sel.state === "cleared" ? "🏆" : "🐉"}</div>
              <div className="muted small mono">BOSS FIGHT</div>
              <h3>{sel.boss}</h3>
              {sel.bossDone && <p className="small muted">Win condition: {sel.bossDone}</p>}
              {sel.badge && <div className="chip accent">{sel.badge}</div>}
            </section>
          )}
          {sel.quests.length > 0 && (
            <section className="card">
              <h2>🗺️ Side quests</h2>
              <ul className="quests">
                {sel.quests.map((q, i) => (
                  <li key={i} style={{ ["--i" as string]: i }}><b>{q.name}</b>{q.done && <span className="muted small">{q.done}</span>}</li>
                ))}
              </ul>
            </section>
          )}
          <section className="card">
            <h2>Skill radar</h2>
            <Radar data={game.areas} />
          </section>
        </div>
      </div>

      <details className="card reading-fold" style={{ marginTop: "1rem" }}>
        <summary><b>📖 Detailed tables</b> <span className="muted small">curriculum areas, skills matrix, interview readiness</span></summary>
        <div style={{ marginTop: "1rem" }}><Details /></div>
      </details>
      <p className="small muted" style={{ marginTop: ".75rem" }}>Source: <Link href={`/vault?p=${encodeURIComponent(game.file)}`}>{game.file}</Link>. Tick skills here or in Obsidian.</p>
    </>
  );
}

async function Details() {
  const [lp, sm, ir, weeks] = await Promise.all([
    readFile(paths.learningProgress), readFile(paths.skillsMatrix), readFile(paths.interviewReadiness), getWeeks(),
  ]);
  const roadmap = await getRoadmap();
  const lpTables = parseTables(lp ?? "");
  const areas = lpTables.find((t) => t.headers.some((h) => /concepts done/i.test(h)));
  const counters = lpTables.find((t) => t.headers.some((h) => /completed/i.test(h)));
  const skills = parseTables(sm ?? "").find((t) => t.headers.some((h) => /domain/i.test(h)));
  const irTables = parseTables(ir ?? "");
  const allObjectives = weeks.flatMap((w) => w.items);
  const doneObjectives = allObjectives.filter((o) => o.done).length;

  const areaRows = (areas?.rows ?? []).map((r) => {
    const idx = areas!.headers.findIndex((h) => /concepts done/i.test(h));
    const m = (r[idx] ?? "").match(/(\d+)\s*\/\s*(\d+)/);
    return { name: plain(r[0]), done: m ? Number(m[1]) : 0, total: m ? Number(m[2]) : 0 };
  });
  const conceptsDone = areaRows.reduce((a, r) => a + r.done, 0);
  const conceptsTotal = areaRows.reduce((a, r) => a + r.total, 0) || 160;

  return (
    <>
      <div className="grid stats" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><div className="value">{conceptsDone}/{conceptsTotal}</div><div className="label">concepts verified</div>
          <div className="bar" style={{ marginTop: ".4rem" }}><span style={{ width: `${(conceptsDone / conceptsTotal) * 100}%` }} /></div></div>
        <div className="card stat"><div className="value">{doneObjectives}/{allObjectives.length}</div><div className="label">weekly objectives done</div>
          <div className="bar" style={{ marginTop: ".4rem" }}><span style={{ width: `${allObjectives.length ? (doneObjectives / allObjectives.length) * 100 : 0}%` }} /></div></div>
      </div>
      <div className="grid two">
        <section className="card">
          <h2>Curriculum areas</h2>
          {areaRows.length ? (
            <ul className="list">
              {areaRows.map((a) => (
                <li key={a.name}>
                  <div className="row" style={{ alignItems: "center" }}><span>{a.name}</span><span className="muted small" style={{ textAlign: "right" }}>{a.done}/{a.total}</span></div>
                  <div className="bar"><span style={{ width: `${a.total ? (a.done / a.total) * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No area table found in Learning-Progress.md.</p>}
          <p className="small"><Link href={`/vault?p=${encodeURIComponent(paths.learningProgress)}`}>Open Learning-Progress →</Link></p>
        </section>
        {counters && (
          <section className="card"><h2>Overall counters</h2><SimpleTable t={counters} statusCols={[3]} /></section>
        )}
      </div>
      {skills && (
        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Skills matrix</h2>
          <SimpleTable t={skills} statusCols={[1]} />
          <p className="small"><Link href={`/vault?p=${encodeURIComponent(paths.skillsMatrix)}`}>Open Skills-Matrix →</Link></p>
        </section>
      )}
      {irTables.map((t, i) => (
        <section className="card" style={{ marginTop: "1rem" }} key={i}>
          <h2>Interview readiness {i === 0 ? "· AI Engineer track" : i === 1 ? "· ML Engineer track" : ""}</h2>
          <SimpleTable t={t} statusCols={t.headers.map((h, j) => (/status|passed/i.test(h) ? j : -1)).filter((j) => j >= 0)} />
        </section>
      ))}
    </>
  );
}
