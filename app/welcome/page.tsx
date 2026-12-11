import Link from "next/link";
import type { Metadata } from "next";
import LoginSheet from "@/components/LoginSheet";
import { isAuthed } from "@/lib/auth";

export const metadata: Metadata = { title: "Questline · your career, played as a game", description: "A gamified learning dashboard: level map, focus timer, daily AI topic, projects and a public portfolio that builds itself." };

const LEVELS = [["🐍", "Python Forge"], ["🏗️", "Python Projects"], ["📚", "RAG Quest"], ["🤖", "Agent Arena"], ["🥋", "ML Dojo"], ["🏰", "Production"], ["🗼", "System Design"], ["☁️", "Cloud"]];
const FEATURES = [
  ["🗺️", "Game map roadmap", "Levels, skills, side quests and boss projects. Every skill has a hands-on exercise and a learn link."],
  ["⏱️", "Focus timer", "Start a session, and the hours log themselves into your daily check-in."],
  ["💬", "Topic of the day", "A 15-minute AI discussion every day. Log your take and the news you saw."],
  ["🧱", "Project board", "Flagship projects with milestone tracks, so you always know the next step to ship."],
  ["🏆", "Wins → resume", "Every win you log becomes resume material and can appear on your public portfolio."],
  ["🤖", "Jarvis (coming)", "Agents that draft posts and job outreach. Nothing goes out without your approval."],
];
const STEPS = [["1", "Plan", "Your roadmap lives as plain Markdown in your own Obsidian vault."], ["2", "Do", "Tick skills, run focus sessions, log what you built."], ["3", "Show", "Progress, projects and wins flow into a public portfolio."]];

export default async function Welcome() {
  const authed = await isAuthed();
  return (
    <div className="landing">
      <nav className="ld-nav">
        <span className="brand"><span className="logo">Q</span> Questline</span>
        <span className="ld-nav-r">
          <Link href="/portfolio">Live example</Link>
          <LoginSheet label="Sign in" className="button" authed={authed} />
        </span>
      </nav>

      <section className="ld-hero">
        <div className="ld-blob a" /><div className="ld-blob b" />
        <div className="ld-kicker mono">LEARN · BUILD · SHIP · GET HIRED</div>
        <h1>Turn daily learning into a <span className="grad-text">career jump</span></h1>
        <p className="ld-sub">A gamified dashboard for becoming an AI engineer. One clear mission a day, real projects, and a portfolio that builds itself while you learn.</p>
        <div className="ld-cta">
          <LoginSheet label="Start today's mission →" className="button big" authed={authed} />
          <Link href="/portfolio" className="button ghost big">See a live journey</Link>
        </div>
        <div className="ld-map" aria-hidden>
          {LEVELS.map(([e, n], i) => (
            <div key={n} className={`ld-node ${i === 0 ? "now" : ""}`} style={{ ["--i" as string]: i }}>
              <span className="ld-orb">{e}</span><span className="ld-lbl">{n}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="ld-section">
        <h2 className="ld-h2">Everything in one place. <span className="muted">Less reading, more doing.</span></h2>
        <div className="ld-features">
          {FEATURES.map(([i, t, d], k) => (
            <article key={t} className="ld-feature" style={{ ["--i" as string]: k }}>
              <span className="ld-ico">{i}</span><h3>{t}</h3><p>{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ld-section">
        <h2 className="ld-h2">How it works</h2>
        <div className="ld-steps">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="ld-step"><span className="ld-num">{n}</span><div><h3>{t}</h3><p className="muted">{d}</p></div></div>
          ))}
        </div>
      </section>

      <section className="ld-final">
        <h2>Day 1 starts with one small win.</h2>
        <LoginSheet label="Open my dashboard →" className="button big" authed={authed} />
      </section>
      <footer className="ld-foot muted small">Built with Next.js · data lives in your own Markdown vault · <Link href="/portfolio">public portfolio</Link></footer>
    </div>
  );
}
