import type { Metadata } from "next";
import Link from "next/link";
import { config } from "@/lib/config";
import { renderMarkdown } from "@/lib/markdown";
import { getPortfolio } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPortfolio();
  return { title: profile.published ? `${profile.name ?? config.ownerName} · AI Engineer Portfolio` : "Portfolio" };
}

export default async function Portfolio() {
  const { profile, about, projects, wins, stats } = await getPortfolio();
  if (!profile.published) {
    return (
      <div className="portfolio"><h1>Portfolio coming soon</h1><p className="muted">This page is being built in public. Check back shortly.</p></div>
    );
  }
  const pubProjects = projects.filter((p) => p.data.public);
  const pubWins = wins.filter((w) => w.isPublic).slice(0, 25);
  const links = [
    profile.github && ["GitHub", profile.github],
    profile.linkedin && ["LinkedIn", profile.linkedin],
    profile.x && ["X", profile.x],
    profile.email && ["Email", `mailto:${profile.email}`],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="portfolio">
      <header style={{ marginBottom: "2rem" }}>
        <h1>{profile.name ?? config.ownerName}</h1>
        {profile.headline && <p style={{ fontSize: "1.15rem" }}>{profile.headline}</p>}
        <p className="muted">{profile.location} {links.map(([l, u]) => <span key={l}> · <a href={u} target="_blank" rel="noreferrer">{l}</a></span>)}</p>
      </header>

      <div className="grid stats" style={{ marginBottom: "2rem" }}>
        <div className="card stat"><div className="value">{Math.round(stats.total)}h</div><div className="label">deliberate practice logged</div></div>
        <div className="card stat"><div className="value">{stats.days}</div><div className="label">study days</div></div>
        <div className="card stat"><div className="value">{stats.streak}</div><div className="label">current streak</div></div>
        <div className="card stat"><div className="value">{pubProjects.length}</div><div className="label">projects</div></div>
      </div>

      {about.trim() && <section className="card prose" style={{ marginBottom: "1.5rem" }} dangerouslySetInnerHTML={{ __html: renderMarkdown(about) }} />}

      {pubProjects.length > 0 && (
        <section style={{ marginBottom: "1.5rem" }}>
          <h2>Projects</h2>
          <div className="grid two">
            {pubProjects.map((p) => (
              <article className="card" key={p.path}>
                <h3>{p.data.title ?? p.name} <span className="badge">{p.data.status}</span></h3>
                <p>{p.data.summary}</p>
                {p.data.stack?.length ? <p className="small muted">{p.data.stack.join(" · ")}</p> : null}
                <p className="small">{p.data.repo && <a href={p.data.repo} target="_blank" rel="noreferrer">Code</a>}{p.data.repo && p.data.demo && " · "}{p.data.demo && <a href={p.data.demo} target="_blank" rel="noreferrer">Demo</a>}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {pubWins.length > 0 && (
        <section className="card">
          <h2>Journey log</h2>
          <ul className="list timeline">
            {pubWins.map((w, i) => (
              <li key={i}><span className="muted small">{w.date}</span><span>{w.win} {/^https?:\/\//.test(w.evidence) && <a href={w.evidence} target="_blank" rel="noreferrer">↗</a>}</span></li>
            ))}
          </ul>
        </section>
      )}
      <p className="muted small" style={{ marginTop: "2rem" }}>Built in public with Next.js · <Link href="/login">owner sign-in</Link></p>
    </div>
  );
}
