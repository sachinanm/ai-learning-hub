import Link from "next/link";
import Flash from "@/components/Flash";
import { paths } from "@/lib/config";
import { todayISO } from "@/lib/dates";
import { getPortfolio } from "@/lib/portfolio";
import { addProjectAction, addWinAction } from "../actions";
import WinBoard from "@/components/WinBoard";
import { getCandidates } from "@/lib/wincandidates";

export default async function Wins({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const [{ wins, projects, profile }, candidates] = await Promise.all([getPortfolio(), getCandidates()]);
  const byCat = wins.reduce<Record<string, number>>((a, w) => ((a[w.category] = (a[w.category] ?? 0) + 1), a), {});
  return (
    <>
      <div className="page-head">
        <div><h1>Wins & Portfolio</h1><p className="muted">Your resume, written daily. Wins go to <code>{paths.wins}</code>; projects and profile live in <code>{paths.portfolio}/</code>.</p></div>
        <Link className="button" href="/portfolio" target="_blank">View public portfolio ↗</Link>
      </div>
      <Flash msg={saved} />
      {!profile.published && (
        <p className="card small">Your public portfolio is hidden. Fill in <Link href={`/vault?p=${encodeURIComponent(`${paths.portfolio}/Profile.md`)}`}>{paths.portfolio}/Profile.md</Link> in Obsidian and set <code>published: true</code> when ready.</p>
      )}
      <section className="card glow" style={{ marginTop: "1rem" }}>
        <div className="card-head"><h2>Tap to log a win</h2><span className="muted small mono">{wins.length} logged</span></div>
        <WinBoard candidates={candidates} />
      </section>
      <div className="grid two" style={{ marginTop: "1rem" }}>
        <section className="card">
          <details className="fold"><summary>Detailed win form (date, evidence link)</summary>
          <form action={addWinAction} className="stack">
            <label>Win (write it as resume impact)<textarea name="win" required placeholder="Shipped async LLM client with retries + jittered backoff; 95% test coverage" style={{ minHeight: 70 }} /></label>
            <div className="row">
              <label>Date<input type="date" name="date" defaultValue={todayISO()} /></label>
              <label>Category<select name="category">{["Learning", "Project", "Certification", "Content", "Interview", "Career"].map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <label>Evidence link<input name="evidence" placeholder="Commit, PR, post, certificate URL" /></label>
            <label className="check"><input type="checkbox" name="isPublic" /> Show on public portfolio</label>
            <button>Save win</button>
          </form>
          </details>
        </section>
        <section className="card">
          <h2>Add a portfolio project</h2>
          <form action={addProjectAction} className="stack">
            <label>Title<input name="title" required placeholder="Production RAG with hybrid search" /></label>
            <label>One-line summary<input name="summary" /></label>
            <div className="row">
              <label>Status<select name="status">{["in-progress", "shipped", "planned"].map((s) => <option key={s}>{s}</option>)}</select></label>
              <label>Stack (comma separated)<input name="stack" placeholder="Python, FastAPI, pgvector" /></label>
            </div>
            <div className="row"><label>Repo URL<input name="repo" /></label><label>Demo URL<input name="demo" /></label></div>
            <label>Details (Markdown: problem, architecture, results)<textarea name="details" /></label>
            <label className="check"><input type="checkbox" name="public" /> Show on public portfolio</label>
            <button>Add project</button>
          </form>
        </section>
      </div>
      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>All wins <span className="muted small">{Object.entries(byCat).map(([k, v]) => `${k} ${v}`).join(" · ")}</span></h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Win</th><th>Category</th><th>Evidence</th><th>Public</th></tr></thead>
            <tbody>
              {wins.map((w, i) => (
                <tr key={i}><td>{w.date}</td><td>{w.win}</td><td>{w.category}</td><td>{/^https?:\/\//.test(w.evidence) ? <a href={w.evidence} target="_blank" rel="noreferrer">link</a> : w.evidence}</td><td>{w.isPublic ? "✓" : ""}</td></tr>
              ))}
              {!wins.length && <tr><td colSpan={5} className="muted">No wins yet. Your first check-in with a win starts this list.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Projects</h2>
        <ul className="list">
          {projects.map((p) => (
            <li key={p.path}>
              <Link href={`/vault?p=${encodeURIComponent(p.path)}`}>{p.data.title ?? p.name}</Link> <span className="badge">{p.data.status}</span> {p.data.public ? <span className="badge good">public</span> : null}
              <div className="muted small">{p.data.summary}</div>
            </li>
          ))}
          {!projects.length && <li className="muted">No projects yet.</li>}
        </ul>
      </section>
    </>
  );
}
