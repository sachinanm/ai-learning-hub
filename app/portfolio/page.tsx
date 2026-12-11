import type { Metadata } from "next";
import Link from "next/link";
import { config } from "@/lib/config";
import { renderMarkdown } from "@/lib/markdown";
import Heatmap from "@/components/Heatmap";
import ProjectCard from "@/components/ProjectCard";
import { todayISO } from "@/lib/dates";
import { getPortfolio } from "@/lib/portfolio";
import { getRoadmap } from "@/lib/roadmap";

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
  const today = todayISO();
  const roadmap = await getRoadmap(today);
  const journeyPct = roadmap.totalWeeks ? Math.min(1, Math.max(0, (roadmap.day - 1) / (roadmap.totalWeeks * 7))) : 0;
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

      <section className="card" style={{ marginBottom: "1.5rem" }}>
        <div className="card-head"><h2>📈 Learning in public</h2><span className="muted small">{roadmap.week > 0 ? `Week ${roadmap.week} of ${roadmap.totalWeeks}` : `Starts ${roadmap.start}`}</span></div>
        <div className="progress-track">
          <span style={{ width: `${journeyPct * 100}%` }} />
          {roadmap.phases.map((ph) => (
            <div key={ph.name} className="mark" style={{ left: `${((ph.fromWeek - 1) / (roadmap.totalWeeks || 1)) * 100}%` }}><i>{ph.name.replace(/^\d+\.\s*/, "")}</i></div>
          ))}
        </div>
        <div className="roadmap" style={{ marginTop: "1.8rem" }}>
          {roadmap.phases.map((ph) => (
            <div key={ph.name} className={`ph ${roadmap.week > ph.toWeek ? "past" : roadmap.current === ph ? "now" : ""}`}>
              <b>{ph.name}</b>
              <span className="muted">Weeks {ph.fromWeek}{ph.toWeek !== ph.fromWeek && `–${ph.toWeek}`}</span>
              <span>{ph.milestone}</span>
            </div>
          ))}
        </div>
        <h3 style={{ marginTop: "1.2rem" }}>Daily practice</h3>
        <Heatmap byDay={stats.byDay} today={today} />
        <p className="muted small" style={{ marginBottom: 0 }}>Each square is a day of logged deliberate practice (goal: 3h/day).</p>
      </section>

      {pubProjects.length > 0 && (
        <section style={{ marginBottom: "1.5rem" }}>
          <h2>Projects</h2>
          <div className="grid two">
            {pubProjects.map((p) => <ProjectCard key={p.path} p={p} />)}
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
