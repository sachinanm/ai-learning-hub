import Link from "next/link";
import Flash from "@/components/Flash";
import ProjectCard from "@/components/ProjectCard";
import { paths } from "@/lib/config";
import { getProjects } from "@/lib/portfolio";
import { addProjectAction } from "../actions";

export default async function Projects({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const projects = await getProjects();
  const flagship = projects.filter((p) => p.data.flagship);
  const other = projects.filter((p) => !p.data.flagship);
  return (
    <>
      <div className="page-head">
        <div><h1>Projects</h1><p className="muted">Your resume projects and their milestones. Tick milestones as you ship; projects marked public appear on your portfolio.</p></div>
        <Link className="button ghost" href="/portfolio" target="_blank">View on portfolio ↗</Link>
      </div>
      <Flash msg={saved} />
      <h2>⭐ Flagship (mentor-suggested, live by Week 13)</h2>
      <div className="grid two" style={{ marginBottom: "1.5rem" }}>
        {flagship.map((p) => <ProjectCard key={p.path} p={p} editable />)}
        {!flagship.length && <p className="muted">No flagship projects yet.</p>}
      </div>
      <h2>Other projects</h2>
      <div className="grid two" style={{ marginBottom: "1.5rem" }}>
        {other.map((p) => <ProjectCard key={p.path} p={p} editable />)}
      </div>
      <section className="card">
        <h2>Add a project</h2>
        <form action={addProjectAction} className="stack">
          <div className="row">
            <label>Title<input name="title" required placeholder="Production RAG with hybrid search" /></label>
            <label>Status<select name="status">{["planned", "in-progress", "shipped"].map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <label>One-line summary<input name="summary" /></label>
          <div className="row"><label>Stack (comma separated)<input name="stack" placeholder="Python, FastAPI, pgvector" /></label><label>Repo URL<input name="repo" /></label><label>Demo URL<input name="demo" /></label></div>
          <label>Details + milestones (Markdown; add a &quot;## Milestones&quot; section with &quot;- [ ] **v1:** …&quot; lines)<textarea name="details" style={{ minHeight: 120 }} defaultValue={"## Milestones\n- [ ] **v1:** \n- [ ] **v2:** \n"} /></label>
          <label className="check"><input type="checkbox" name="public" /> Show on public portfolio</label>
          <button style={{ alignSelf: "flex-start" }}>Add project</button>
        </form>
        <p className="muted small">Saved in <code>{paths.portfolio}/Projects/</code>.</p>
      </section>
    </>
  );
}
