import Link from "next/link";
import Radar from "./Radar";
import type { GameMap } from "@/lib/gamemap";
import type { Tech } from "@/lib/techstack";
import type { Cert } from "@/lib/practice";
import { iconFor } from "@/lib/techicons";

/** "Where I stand": radar by area + Have it / Getting better / Up next + cert medals. */
export default function SkillRadar({ game, stack, certs }: { game: GameMap; stack: Tech[]; certs: Cert[] }) {
  const all = game.levels.flatMap((l) => l.skills);
  const have = stack.filter((t) => t.total > 0 && t.done >= t.total);
  const doneSkills = all.filter((s) => s.done);
  const better = stack.filter((t) => t.done > 0 && t.done < t.total).sort((a, b) => b.done / b.total - a.done / a.total);
  const cur = game.current ?? game.levels[0];
  const nextSkills = (cur?.skills ?? []).filter((s) => !s.done).sort((a, b) => Number(b.star) - Number(a.star)).slice(0, 8);
  const main = certs.filter((c) => !c.optional);

  return (
    <section className="sr-wrap">
      <div className="card">
        <div className="card-head"><h2>📡 Skill radar</h2><span className="muted small mono">{doneSkills.length}/{all.length}</span></div>
        <Radar data={game.areas} />
      </div>
      <div className="card">
        <div className="card-head"><h2>Where I stand</h2><Link href="/progress" className="small">Game map →</Link></div>
        <div className="sr-cols">
          <div className="sr-col done">
            <h3>✅ I have it <small>{have.length + doneSkills.length}</small></h3>
            <div className="sr-list">
              {have.map((t) => <span key={t.name} className="sr-item">{iconFor(t.name)} {t.short || t.name}</span>)}
              {doneSkills.slice(-10).reverse().map((s) => <span key={s.line} className="sr-item">✓ {s.name}</span>)}
              {have.length + doneSkills.length === 0 && <span className="sr-empty">Empty for now. Tick your first skill on Day 1 and it lands here.</span>}
            </div>
          </div>
          <div className="sr-col doing">
            <h3>🔨 Getting better <small>{better.length}</small></h3>
            <div className="sr-list">
              {better.slice(0, 12).map((t) => <span key={t.name} className="sr-item">{iconFor(t.name)} {t.short || t.name} <i>{t.done}/{t.total}</i></span>)}
              {better.length === 0 && <span className="sr-empty">Tools you have started but not finished show up here with how far along you are.</span>}
            </div>
          </div>
          <div className="sr-col next">
            <h3>🎯 Up next <small>{cur ? `L${cur.n}` : ""}</small></h3>
            <div className="sr-list">
              {nextSkills.map((s) => <span key={s.line} className="sr-item" title={s.note}>{s.star ? "★" : "○"} {s.name}</span>)}
              {nextSkills.length === 0 && <span className="sr-empty">Level cleared. Open the game map for the next one.</span>}
            </div>
          </div>
        </div>
        {main.length > 0 && (
          <>
            <div className="card-head" style={{ marginTop: "1rem", marginBottom: 0 }}><h3 style={{ margin: 0, fontSize: ".9rem" }}>🎓 Certifications <span className="muted small">{main.filter((c) => c.done).length}/{main.length}</span></h3><Link href="/practice" className="small">Practice →</Link></div>
            <div className="sr-certs">
              {main.map((c) => <span key={c.line} className={`sr-cert ${c.done ? "got" : ""}`} title={`${c.when} · ${c.cost}`}><b>{c.done ? "🏅" : "🎖️"}</b>{c.name.replace(/^AWS Certified\s*/i, "AWS ").slice(0, 46)}</span>)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
