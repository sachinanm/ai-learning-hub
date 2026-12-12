"use client";
import { useRef, useState } from "react";
import { toggleMilestoneFast } from "@/app/(hub)/fast-actions";

type M = { line: number; label: string; text: string; done: boolean; raw: string };

/** Milestones as a stepping-stone track. Click a stone to tick it (instant, saves in background). */
export default function MilestoneTrack({ path, items, editable }: { path: string; items: M[]; editable: boolean }) {
  const [state, setState] = useState(items.map((m) => ({ ...m })));
  const [error, setError] = useState("");
  const chain = useRef(Promise.resolve());
  const done = state.filter((m) => m.done).length;
  const pct = state.length ? done / state.length : 0;

  const toggle = (i: number) => {
    if (!editable) return;
    const want = !state[i].done;
    setState((s) => s.map((m, j) => (j === i ? { ...m, done: want } : m)));
    setError("");
    chain.current = chain.current.then(async () => {
      const cur = stateRef.current[i];
      const r = await toggleMilestoneFast(path, cur.line, cur.raw);
      if (r.ok && r.raw) setState((s) => s.map((m, j) => (j === i ? { ...m, raw: r.raw! } : m)));
      else if (!r.ok) { setState((s) => s.map((m, j) => (j === i ? { ...m, done: !want } : m))); setError(r.error); }
    });
  };
  const stateRef = useRef(state);
  stateRef.current = state;

  return (
    <div className={`ms-track ${state.length > 4 ? "many" : ""}`}>
      <div className="ms-inner">
      <div className="ms-rail"><span style={{ width: `${pct * 100}%` }} /></div>
      <ol className="ms-stones">
        {state.map((m, i) => (
          <li key={m.line} className={m.done ? "done" : i === done ? "next" : ""} style={{ ["--i" as string]: i }}>
            <button type="button" onClick={() => toggle(i)} disabled={!editable} aria-pressed={m.done} title={m.text.replace(/\*\*|`/g, "")}>
              {m.done ? "✓" : i + 1}
            </button>
            <b>{m.label || `Step ${i + 1}`}</b>
            <span>{m.text.replace(/\*\*|`/g, "")}</span>
          </li>
        ))}
      </ol>
      </div>
      {state.length > 4 && <div className="ms-hint muted small">swipe for all {state.length} milestones →</div>}
      {error && <p className="skill-err">⚠️ {error}</p>}
    </div>
  );
}
