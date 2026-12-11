import type { Milestone, Project } from "@/lib/portfolio";
import MilestoneTrack from "./MilestoneTrack";
import Ring from "./Ring";

type P = { path: string; name: string; data: Project; milestones: Milestone[]; progress: number };

const tagHue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

/** Project as a mission card: progress ring, milestone track, stack tags. `editable` = private pages only. */
export default function ProjectCard({ p, editable = false }: { p: P; editable?: boolean }) {
  const status = p.data.status ?? "planned";
  const statusIcon = status === "shipped" ? "🚀" : status === "in-progress" ? "⚙️" : "🗺️";
  return (
    <article data-tilt className={`card project-card ${p.data.flagship ? "flagship glow" : ""}`}>
      <div className="pc-top">
        <Ring value={p.progress} size={64} stroke={6} label={`${Math.round(p.progress * 100)}%`} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="chips" style={{ marginBottom: ".25rem" }}>
            {p.data.flagship && <span className="chip accent">⭐ Flagship</span>}
            <span className={`chip st-${status}`}>{statusIcon} {status}</span>
            {p.data.suggested_by === "mentor" && <span className="chip">🧭 mentor pick</span>}
          </div>
          <h3 className="pc-title">{p.data.title ?? p.name}</h3>
          {p.data.summary && <p className="muted pc-sum">{p.data.summary}</p>}
        </div>
      </div>
      {p.milestones.length > 0 && <MilestoneTrack path={p.path} items={p.milestones} editable={editable} />}
      <div className="pc-foot">
        <div className="tags">{(p.data.stack ?? []).map((t) => <span key={t} className="tag" style={{ ["--h" as string]: tagHue(t) }}>{t}</span>)}</div>
        <span className="pc-links">
          {p.data.repo && <a href={p.data.repo} target="_blank" rel="noreferrer">⌥ Code</a>}
          {p.data.demo && <a href={p.data.demo} target="_blank" rel="noreferrer">▶ Demo</a>}
        </span>
      </div>
      {p.data.target && <p className="muted small" style={{ margin: ".5rem 0 0" }}>🎯 {p.data.target}</p>}
    </article>
  );
}
