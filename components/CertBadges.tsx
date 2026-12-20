"use client";
import { useRef, useState } from "react";
import { toggleCertFast } from "@/app/(hub)/fast-actions";

type C = { line: number; raw: string; done: boolean; when: string; name: string; cost: string; why: string; optional: boolean; free?: boolean; link?: string };
const ICON = (n: string) => (/google/i.test(n) ? "🔷" : /openai/i.test(n) ? "🌀" : /ibm/i.test(n) ? "🟦" : /cs50|harvard/i.test(n) ? "🎓" : /anthropic|claude/i.test(n) ? "🧠" : /practitioner/i.test(n) ? "☁️" : /generative|genai/i.test(n) ? "🏆" : /architect/i.test(n) ? "🏛️" : /machine learning/i.test(n) ? "🤖" : /databricks/i.test(n) ? "🧱" : "🎓");

export default function CertBadges({ certs }: { certs: C[] }) {
  const [state, setState] = useState(certs);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState("");
  const chain = useRef(Promise.resolve());
  const toggle = (i: number) => {
    const want = !state[i].done;
    setState((s) => s.map((c, j) => (j === i ? { ...c, done: want } : c)));
    chain.current = chain.current.then(async () => {
      const r = await toggleCertFast(state[i].line, ref.current[i].raw);
      if (r.ok && r.raw) setState((s) => s.map((c, j) => (j === i ? { ...c, raw: r.raw! } : c)));
      else if (!r.ok) { setState((s) => s.map((c, j) => (j === i ? { ...c, done: !want } : c))); setError(r.error); }
    });
  };
  const ref = useRef(state); ref.current = state;
  return (
    <div>
      {error && <p className="skill-err">⚠️ {error}</p>}
      <div className="cert-row">
        {state.map((c, i) => (
          <div key={c.line} className={`cert ${c.done ? "earned" : ""} ${c.optional ? "optional" : ""}`} style={{ ["--i" as string]: i }}>
            <button type="button" className="medal" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              <span className="medal-ico">{ICON(c.name)}</span>
              {c.done && <span className="medal-check">✓</span>}
            </button>
            <b className="cert-name">{c.name.replace(/^AWS Certified\s*/i, "AWS ").replace(/\s*–\s*/g, " – ")}</b>
            <span className="muted small">{c.when.replace(/\(.*?\)/g, "").trim()} · {c.cost}</span>
            {open === i && (
              <div className="cert-pop">
                <p>{c.why}</p>
                {c.link && <a className="cert-link" href={c.link} target="_blank" rel="noreferrer">Open course ↗</a>}
                <button type="button" onClick={() => toggle(i)}>{c.done ? "Mark not earned" : "🎉 I earned it!"}</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
