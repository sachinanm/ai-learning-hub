import Link from "next/link";
import Flash from "@/components/Flash";
import ProjectCard from "@/components/ProjectCard";
import Ring from "@/components/Ring";
import { paths } from "@/lib/config";
import { getGameMap } from "@/lib/gamemap";
import { getProjects } from "@/lib/portfolio";
import { listDir } from "@/lib/store";
import { addProjectAction } from "../actions";

export default async function Projects({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const [projects, game, projDir] = await Promise.all([getProjects(), getGameMap(), listDir("02 Projects").catch(() => [])]);
  const coverage = [...projDir].map((e) => (typeof e === "string" ? e : (e as { name: string }).name)).filter((n) => /^Project Coverage Map.*\.md$/i.test(n)).sort().pop();
  const flagship = projects.filter((p) => p.data.flagship);
  const other = projects.filter((p) => !p.data.flagship);
  const allMs = projects.flatMap((p) => p.milestones);
  const msDone = allMs.filter((m) => m.done).length;
  const shipped = projects.filter((p) => p.data.status === "shipped").length;
  const levels = game?.levels ?? [];

  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">PROJECT BOARD</div>
          <h1>Build things that <span className="grad-text">get you hired</span></h1>
          <div className="chips">
            <span className="chip accent">🧱 {projects.length} projects</span>
            <span className="chip">🚀 {shipped} shipped</span>
            <span className="chip">🏁 {msDone}/{allMs.length} milestones</span>
            <Link className="chip" href="/portfolio" target="_blank">🌐 Public portfolio ↗</Link>
          </div>
        </div>
        <Ring value={allMs.length ? msDone / allMs.length : 0} size={110} stroke={9} label={`${Math.round((allMs.length ? msDone / allMs.length : 0) * 100)}%`} />
      </header>
      <Flash msg={saved} />

      <h2 className="sec-title">⭐ Flagship projects <span className="muted small">live MVPs by Week 13 · your main interview stories</span>{coverage && <Link href={`/vault?p=${encodeURIComponent(`02 Projects/${coverage}`)}`} className="chip" style={{ marginLeft: ".6rem" }}>🗺️ What each project proves</Link>}</h2>
      <div className="grid two" style={{ marginBottom: "2rem" }}>
        {flagship.map((p) => <ProjectCard key={p.path} p={p} editable />)}
        {!flagship.length && <p className="muted">No flagship projects yet.</p>}
      </div>

      {levels.length > 0 && (
        <>
          <h2 className="sec-title">🗺️ Quest board <span className="muted small">every build in your roadmap, level by level</span></h2>
          <div className="quest-board">
            {levels.map((l, li) => (
              <section key={l.n} className={`qb-col ${l.state}`} style={{ ["--i" as string]: li }}>
                <Link href={`/progress?level=${l.n}#level`} className="qb-head">
                  <span className="qb-emoji">{l.emoji || "⭐"}</span>
                  <span><span className="lv-num">LV {l.n}</span><b>{l.name}</b></span>
                </Link>
                {l.quests.map((q, i) => (
                  <div key={i} className="qb-card">
                    <span className="qb-kind">{/^big project/i.test(q.name) ? "🏗️ Big build" : "⚔️ Quest"}</span>
                    <b>{q.name.replace(/^Big Project \d:\s*/i, "")}</b>
                    {q.done && <span className="muted small">{q.done}</span>}
                  </div>
                ))}
                {l.boss && (
                  <div className="qb-card boss-card">
                    <span className="qb-kind">🐉 Boss</span>
                    <b>{l.boss}</b>
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      )}

      {other.length > 0 && (
        <>
          <h2 className="sec-title" style={{ marginTop: "2rem" }}>🧩 Other projects</h2>
          <div className="grid two" style={{ marginBottom: "1.5rem" }}>
            {other.map((p) => <ProjectCard key={p.path} p={p} editable />)}
          </div>
        </>
      )}

      <details className="card fold-card" style={{ marginTop: "1rem" }}>
        <summary className="fold-sum">➕ Add a project</summary>
        <form action={addProjectAction} className="stack" style={{ marginTop: "1rem" }}>
          <div className="row">
            <label>Title<input name="title" required placeholder="Production RAG with hybrid search" /></label>
            <label>Status<select name="status">{["planned", "in-progress", "shipped"].map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <label>One-line summary<input name="summary" /></label>
          <div className="row"><label>Stack (comma separated)<input name="stack" placeholder="Python, FastAPI, pgvector" /></label><label>Repo URL<input name="repo" /></label><label>Demo URL<input name="demo" /></label></div>
          <label>Details + milestones (Markdown; add a &quot;## Milestones&quot; section with &quot;- [ ] **v1:** …&quot; lines)<textarea name="details" style={{ minHeight: 120 }} defaultValue={"## Milestones\n- [ ] **v1:** \n- [ ] **v2:** \n"} /></label>
          <label className="check"><input type="checkbox" name="public" /> Show on public portfolio</label>
          <button style={{ alignSelf: "flex-start" }}>Add project</button>
          <p className="muted small">Saved in <code>{paths.portfolio}/Projects/</code>.</p>
        </form>
      </details>
    </>
  );
}
