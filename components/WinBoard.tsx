"use client";
import { useState, useTransition } from "react";
import { logWinFast } from "@/app/(hub)/fast-actions";

type C = { win: string; category: string; evidence: string; source: "mentor" | "auto"; line?: number; raw?: string; emoji: string };
const CATS: [string, string][] = [["Learning", "📘"], ["Project", "🚀"], ["Certification", "🎓"], ["Content", "📣"], ["Interview", "🎤"], ["Career", "💼"]];
const QUICK: [string, string, string][] = [
  ["📣", "Content", "Posted today's learning on LinkedIn"], ["🐦", "Content", "Shared a TIL on X"], ["🧪", "Project", "Added tests and pushed to GitHub"],
  ["🐛", "Project", "Debugged and fixed a tricky bug"], ["🎤", "Interview", "Did a mock interview"], ["🤝", "Career", "Got a referral / recruiter reply"],
];

/** Tap-to-log wins: mentor-flagged cards, auto suggestions, quick templates, and a one-line custom win. */
export default function WinBoard({ candidates }: { candidates: C[] }) {
  const [logged, setLogged] = useState<Set<string>>(new Set());
  const [burst, setBurst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [cat, setCat] = useState("Learning");
  const [pub, setPub] = useState(false);
  const [, start] = useTransition();

  const log = (key: string, win: string, category: string, evidence = "", line?: number, raw?: string) => {
    if (logged.has(key)) return;
    setLogged((s) => new Set(s).add(key)); setBurst(key); setError(null);
    setTimeout(() => setBurst((b) => (b === key ? null : b)), 1200);
    start(async () => {
      const r = await logWinFast(win, category, evidence, pub, line, raw);
      if (!r.ok) { setError(r.error); setLogged((s) => { const n = new Set(s); n.delete(key); return n; }); }
    });
  };

  const mentor = candidates.filter((c) => c.source === "mentor");
  const auto = candidates.filter((c) => c.source === "auto");
  const card = (c: C, key: string, flag?: string) => (
    <div role="button" tabIndex={0} key={key} className={`win-card ${logged.has(key) ? "logged" : ""} ${burst === key ? "burst" : ""}`} onClick={() => log(key, c.win, c.category, c.evidence, c.line, c.raw)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), log(key, c.win, c.category, c.evidence, c.line, c.raw))}>
      {flag && <span className="win-flag">{flag}</span>}
      <span className="win-emoji">{logged.has(key) ? "🏆" : c.emoji}</span>
      <span className="win-text">{c.win}</span>
      <span className="win-meta">{c.category}{logged.has(key) ? " · logged ✓" : " · tap to log"}</span>
      {burst === key && <span className="confetti" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ["--i" as string]: i }} />)}</span>}
    </div>
  );

  return (
    <div className="win-board">
      {error && <p className="error">⚠️ Could not save: {error}</p>}
      <div className="win-row">
        <label className="check small"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> New wins show on my public portfolio</label>
      </div>
      {mentor.length > 0 && (<><h3 className="win-h">🏆 Flagged by your mentor</h3><div className="win-grid">{mentor.map((c, i) => card(c, `m${i}`, "Mentor"))}</div></>)}
      {auto.length > 0 && (<><h3 className="win-h">✨ You earned these</h3><div className="win-grid">{auto.map((c, i) => card(c, `a${i}`))}</div></>)}
      <h3 className="win-h">⚡ Quick wins</h3>
      <div className="win-grid quick">{QUICK.map(([e, c, w], i) => card({ win: w, category: c, evidence: "", source: "auto", emoji: e }, `q${i}-${logged.has(`q${i}`) ? 1 : 0}`))}</div>
      <h3 className="win-h">✍️ Something else</h3>
      <div className="win-custom">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="One line, e.g. Shipped VaultSearch CLI with 90% test coverage" onKeyDown={(e) => e.key === "Enter" && text.trim() && (log(`c${Date.now()}`, text, cat), setText(""))} />
        <div className="chips">{CATS.map(([c, e]) => <button type="button" key={c} className={`chip ${cat === c ? "accent" : ""}`} onClick={() => setCat(c)}>{e} {c}</button>)}</div>
        <button type="button" disabled={!text.trim()} onClick={() => { log(`c${Date.now()}`, text, cat); setText(""); }}>🏆 Log win</button>
      </div>
    </div>
  );
}
