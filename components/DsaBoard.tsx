"use client";
import { useState } from "react";
import { bumpDsaFast } from "@/app/(hub)/fast-actions";
import Ring from "./Ring";
import Magnify from "./Magnify";

type P = { name: string; total: number; solved: number; icon: string };

export default function DsaBoard({ patterns }: { patterns: P[] }) {
  const [state, setState] = useState(patterns);
  const [pop, setPop] = useState<string | null>(null);
  const [error, setError] = useState("");
  const solved = state.reduce((a, p) => a + p.solved, 0);
  const total = state.reduce((a, p) => a + p.total, 0);
  const bump = async (name: string, d: number) => {
    const before = state;
    setState((s) => s.map((p) => (p.name === name ? { ...p, solved: Math.max(0, Math.min(p.total, p.solved + d)) } : p)));
    if (d > 0) { setPop(name); setTimeout(() => setPop(null), 700); }
    const r = await bumpDsaFast(name, d);
    if (!r.ok) { setState(before); setError(r.error); }
  };
  return (
    <div>
      <div className="dsa-head">
        <Ring value={solved / total} size={96} stroke={8} label={`${solved}`} />
        <div>
          <h3 style={{ margin: 0 }}>{solved} / {total} NeetCode problems</h3>
          <p className="muted small" style={{ margin: ".2rem 0 0" }}>Solved one? Tap <b>＋</b> on its pattern. Goal: 3 h a week, about 5 problems.</p>
          <a className="small" href="https://neetcode.io/roadmap" target="_blank" rel="noreferrer">Open NeetCode roadmap ↗</a>
        </div>
      </div>
      {error && <p className="skill-err">⚠️ {error}</p>}
      <Magnify className="dsa-grid" selector=".dsa-node" radius={150} max={0.16}>
        {state.map((p, i) => {
          const pct = p.solved / p.total;
          return (
            <div key={p.name} className={`dsa-node ${p.solved ? "lit" : ""} ${pct === 1 ? "full" : ""} ${pop === p.name ? "pop" : ""}`} style={{ ["--i" as string]: i, ["--h" as string]: (i * 20 + 200) % 360 }}>
              <Ring value={pct} size={58} stroke={5} hue={(i * 20 + 200) % 360} label={p.icon} />
              <div className="dsa-meta"><b>{p.name}</b><span className="mono small">{p.solved}/{p.total}</span></div>
              <div className="dsa-btns">
                <button type="button" className="ghost" onClick={() => bump(p.name, -1)} aria-label={`Undo ${p.name}`} disabled={!p.solved}>−</button>
                <button type="button" onClick={() => bump(p.name, 1)} aria-label={`Solved a ${p.name} problem`} disabled={p.solved >= p.total}>＋</button>
              </div>
              {pop === p.name && <span className="plus-one">+1 🎉</span>}
            </div>
          );
        })}
      </Magnify>
    </div>
  );
}
