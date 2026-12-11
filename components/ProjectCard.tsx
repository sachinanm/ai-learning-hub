import { toggleMilestoneAction } from "@/app/(hub)/actions";
import type { Milestone, Project } from "@/lib/portfolio";

type P = { path: string; name: string; data: Project; milestones: Milestone[]; progress: number };

/** Project card with milestone progress. `editable` adds tick boxes (private pages only). */
export default function ProjectCard({ p, editable = false }: { p: P; editable?: boolean }) {
  const done = p.milestones.filter((m) => m.done).length;
  const statusCls = p.data.status === "shipped" ? "good" : p.data.status === "in-progress" ? "warn" : "";
  return (
    <article className={`card ${p.data.flagship ? "glow" : ""}`}>
      <div className="row" style={{ alignItems: "center", marginBottom: ".4rem" }}>
        <h3 style={{ margin: 0, fontSize: "1.1rem", flex: "1 1 auto" }}>{p.data.title ?? p.name}</h3>
        <span style={{ flex: "none" }} className="chips">
          {p.data.flagship && <span className="chip accent">⭐ Flagship</span>}
          <span className={`badge ${statusCls}`}>{p.data.status ?? "planned"}</span>
        </span>
      </div>
      <p className="muted" style={{ margin: "0 0 .75rem" }}>{p.data.summary}</p>
      {p.milestones.length > 0 && (
        <>
          <div className="row small muted" style={{ justifyContent: "space-between" }}>
            <span style={{ flex: "none" }}>Milestones {done}/{p.milestones.length}</span>
            <span style={{ flex: "none" }} className="mono">{Math.round(p.progress * 100)}%</span>
          </div>
          <div className="bar" style={{ margin: ".35rem 0 .75rem" }}><span style={{ width: `${p.progress * 100}%` }} /></div>
          <ul className="list">
            {p.milestones.map((m) => (
              <li key={m.line} className={`objective ${m.done ? "done" : ""}`} style={{ padding: ".45rem 0" }}>
                {editable ? (
                  <form action={toggleMilestoneAction}>
                    <input type="hidden" name="path" value={p.path} />
                    <input type="hidden" name="line" value={m.line} />
                    <input type="hidden" name="raw" value={m.raw} />
                    <button className="box" aria-label={m.done ? "Mark not done" : "Mark done"}>{m.done ? "✓" : ""}</button>
                  </form>
                ) : (
                  <span style={{ width: 22, flexShrink: 0, textAlign: "center" }}>{m.done ? "✅" : "○"}</span>
                )}
                <span className="text small">{m.label && <strong>{m.label}: </strong>}{m.text.replace(/\*\*/g, "").replace(/`/g, "")}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="row small" style={{ marginTop: ".6rem", alignItems: "center" }}>
        {p.data.stack?.length ? <span className="muted" style={{ flex: "1 1 auto" }}>{p.data.stack.join(" · ")}</span> : null}
        <span style={{ flex: "none" }}>
          {p.data.repo && <a href={p.data.repo} target="_blank" rel="noreferrer">Code</a>}
          {p.data.repo && p.data.demo && " · "}
          {p.data.demo && <a href={p.data.demo} target="_blank" rel="noreferrer">Demo</a>}
        </span>
      </div>
      {p.data.target && <p className="muted small" style={{ margin: ".4rem 0 0" }}>🎯 {p.data.target}</p>}
    </article>
  );
}
