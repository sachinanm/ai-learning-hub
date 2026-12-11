"use client";
import { useRef, useState } from "react";
import { toggleSkillFast } from "@/app/(hub)/fast-actions";
import { celebrate } from "@/lib/celebrate";

type P = { line: number; raw: string; done: boolean; star: boolean; name: string; note: string; ex: string; link: string; hue: number; i: number };

export default function SkillChip(p: P) {
  const [done, setDone] = useState(p.done);
  const [error, setError] = useState("");
  const raw = useRef(p.raw);
  const busy = useRef(Promise.resolve());

  const click = (e: React.MouseEvent) => {
    const want = !done;
    if (want) celebrate(e.currentTarget, p.star ? "+20 XP ★" : "+10 XP ✨", p.star);
    setDone(want); setError("");
    // Serialize saves so rapid clicks stay in order.
    busy.current = busy.current.then(async () => {
      const r = await toggleSkillFast(p.line, raw.current);
      if (r.ok && r.raw) raw.current = r.raw;
      else if (!r.ok) { setDone(!want); setError(r.error); }
    });
  };

  return (
    <div className={`skill ${done ? "done" : ""} ${p.star ? "star" : ""}`} style={{ ["--h" as string]: p.hue, ["--i" as string]: p.i }}>
      <button type="button" onClick={click} title={p.note || p.name} aria-pressed={done} aria-label={`${done ? "Unmark" : "Mark"} ${p.name}`}>
        <span className="skill-check">{done ? "✓" : p.star ? "★" : ""}</span>
        <span className="skill-name">{p.name}</span>
        {p.ex && <span className="skill-ex" aria-hidden>🏋️</span>}
        {(p.note || p.ex) && <span className="skill-tip">{p.note}{p.ex && <><br /><b>🏋️ Practice:</b> {p.ex}</>}</span>}
      </button>
      {p.link && <a className="skill-link" href={p.link} target="_blank" rel="noopener noreferrer" title={`Learn: ${p.name}`} aria-label={`Learn ${p.name}`}>↗</a>}
      {error && <span className="skill-err">⚠️ {error}</span>}
    </div>
  );
}
