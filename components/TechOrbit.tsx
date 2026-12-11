"use client";
import { useMemo, useState } from "react";
import Magnify from "./Magnify";

type Tech = { name: string; short: string; cat: string; ring: "core" | "working" | "awareness" | "bonus"; level: string; why: string; group: string; cert: string; done: number; total: number };
const RING_LABEL = { core: "Core · use daily", working: "Working · can build", awareness: "Awareness · can explain", bonus: "Bonus · later" } as const;
const ICON: Record<string, string> = {
  python: "🐍", sql: "🗃️", typescript: "🟦", rust: "🦀", pydantic: "📐", pytest: "🧪", httpx: "🌐", fastapi: "⚡", pandas: "🐼", numpy: "🔢", "scikit-learn": "📊", pytorch: "🔥",
  hugging: "🤗", streamlit: "🖥️", polars: "🐻‍❄️", claude: "🧠", openai: "💬", "open-weight": "🦙", embedding: "🧲", speech: "🎙️", qdrant: "🗄️", pgvector: "🐘", redis: "🟥", bm25: "🔎",
  pinecone: "🌲", neo4j: "🕸️", "raw": "🔁", orchestration: "🎼", langgraph: "🕸️", mcp: "🔌", "claude agent": "🛠️", crewai: "👥", a2a: "📡", "custom eval": "📏", ragas: "🧮",
  langfuse: "🔭", guardrails: "🛡️", vllm: "🚀", ollama: "🦙", quantization: "🪶", aws: "☁️", docker: "🐳", "github actions": "🔁", git: "🌿", linux: "🐚", kubernetes: "☸️",
  terraform: "🧱", bedrock: "🪨", sagemaker: "🧪", lambda: "λ", ec2: "🖥️", ecs: "📦", s3: "🪣", dynamodb: "⚡", rds: "🐘", iam: "🔐", vpc: "🛰️", cloudwatch: "📈", "api gateway": "🚪", sqs: "📨", sns: "📣", "step functions": "🪜", kms: "🔑", cloudfront: "🌍", opensearch: "🔎", "global infra": "🌐", "shared resp": "🤝", "well-architected": "🏛️", cost: "💰", "least privilege": "🔐", azure: "🔷", "message queues": "📨", kafka: "📮", spark: "✨", "claude code": "⌨️", "agent skills": "📜", mlflow: "🧬",
};
const iconFor = (n: string) => { const l = n.toLowerCase(); const k = Object.keys(ICON).sort((a, b) => b.length - a.length).find((k) => l.startsWith(k) || l.includes(k)); return k ? ICON[k] : "✦"; };

const AWS_CATS = ["AWS Concepts", "AWS Services"];

export default function TechOrbit({ items: all }: { items: Tech[] }) {
  const main = useMemo(() => all.filter((t) => !AWS_CATS.includes(t.cat)), [all]);
  const aws = useMemo(() => all.filter((t) => AWS_CATS.includes(t.cat)), [all]);
  const [mode, setMode] = useState<"all" | "aws">("all");
  const items = mode === "aws" ? aws : main;
  const keyOf = (t: Tech) => (mode === "aws" ? t.group || t.cat : t.cat);
  const cats = useMemo(() => [...new Set(items.map(keyOf))], [items, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const hue = (c: string) => Math.round((cats.indexOf(c) / Math.max(1, cats.length)) * 360 + (mode === "aws" ? 20 : 250)) % 360;
  const [focus, setFocus] = useState<string | null>(null);
  const [sel, setSel] = useState<Tech | null>(null);
  const [spin, setSpin] = useState(true);
  const go = (m: "all" | "aws") => { setMode(m); setFocus(null); setSel(null); };

  // Orbits: in AWS mode concepts form the inner circle and services the outer ones.
  const orbitOf = (t: Tech): number => mode === "aws"
    ? (t.cat === "AWS Concepts" ? 0.36 : t.ring === "awareness" ? 0.92 : 0.68)
    : { core: 0.3, working: 0.56, awareness: 0.78, bonus: 0.95 }[t.ring];
  const placed = useMemo(() => {
    const groups = new Map<number, Tech[]>();
    for (const t of items) groups.set(orbitOf(t), [...(groups.get(orbitOf(t)) ?? []), t]);
    const out: (Tech & { x: number; y: number; pd: number })[] = [];
    let k = 0;
    for (const [r, list] of [...groups].sort((a, b) => a[0] - b[0])) {
      list.sort((a, b) => cats.indexOf(keyOf(a)) - cats.indexOf(keyOf(b)));
      const circ = Math.PI * r * 760; // px at full size
      const base = r < 0.4 ? 66 : r < 0.6 ? 58 : r < 0.8 ? 52 : 48;
      // Crowded orbit: stagger planets on two tracks (zig-zag) to double the room.
      const zig = (circ / list.length) < base * 0.95;
      const pd = Math.max(40, Math.min(base, (circ / list.length) * (zig ? 1.6 : 0.92)));
      const off = -90 + k++ * 13;
      list.forEach((t, i) => {
        const a = ((off + (360 * i) / list.length) * Math.PI) / 180;
        const rr = zig ? r + (i % 2 ? 0.055 : -0.055) : r;
        out.push({ ...t, x: 50 + Math.cos(a) * rr * 50, y: 50 + Math.sin(a) * rr * 50, pd });
      });
    }
    return out;
  }, [items, cats, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const rings = mode === "aws" ? [[0.92, "more services"], [0.68, "services"], [0.36, "concepts"]] as const : [[0.95, "bonus"], [0.78, "awareness"], [0.56, "working"], [0.3, "core"]] as const;

  const lit = items.filter((t) => t.done > 0).length;
  return (
    <div className="orbit-wrap">
      <div className="orbit-side">
        {mode === "aws" && <button type="button" className="ghost small" onClick={() => go("all")}>← Back to all tech</button>}
        <div className="orbit-filters">
          <button type="button" className={`chip ${focus === null ? "accent" : ""}`} onClick={() => setFocus(null)}>All {items.length}</button>
          {cats.map((c) => (
            <button type="button" key={c} className={`chip ${focus === c ? "accent" : ""}`} style={{ ["--h" as string]: hue(c) }} onClick={() => setFocus(focus === c ? null : c)}>
              <i className="dot" />{c}
            </button>
          ))}
        </div>
        <div className="orbit-card" key={sel?.name ?? mode}>
          {sel ? (
            <>
              <div className="oc-ico" style={{ ["--h" as string]: hue(keyOf(sel)) }}>{iconFor(sel.name)}</div>
              <div className="muted small mono">{(mode === "aws" ? `${sel.cat} · ${sel.group}` : sel.cat).toUpperCase()}</div>
              <h3>{sel.name}</h3>
              <div className="chips">
                <span className="chip accent">{RING_LABEL[sel.ring]}</span>
                {sel.level && <span className="chip">🗺️ Level {sel.level}</span>}
                {sel.cert && sel.cert.split(/,\s*/).map((c) => <span key={c} className="chip">🎓 {c}</span>)}
              </div>
              {sel.why && <p>{sel.why}</p>}
              <div className="oc-bar"><span style={{ width: `${sel.total ? (sel.done / sel.total) * 100 : 0}%` }} /></div>
              <p className="muted small">{sel.total ? `${sel.done}/${sel.total} linked roadmap skills earned` : "Not linked to a roadmap skill yet"}</p>
              {mode === "all" && /^aws\b/i.test(sel.name) && aws.length > 0 && <button type="button" onClick={() => go("aws")}>🔭 Zoom into AWS ({aws.length})</button>}
            </>
          ) : mode === "aws" ? (
            <>
              <div className="oc-ico">☁️</div>
              <h3>AWS universe</h3>
              <p className="muted">Inner circle: the <b>concepts</b> behind AWS. Outer circles: the <b>services</b> you&apos;ll actually use. Each one shows its cert: AIF = AI Practitioner, AIP = GenAI Developer Pro, SAA = Solutions Architect.</p>
            </>
          ) : (
            <>
              <div className="oc-ico">🪐</div>
              <h3>Your tech universe</h3>
              <p className="muted">Core tools sit at the centre; bonus ones orbit on the outside. Tap any planet to see why it matters and when you learn it. Planets light up as you earn their skills.</p>
              {aws.length > 0 && <button type="button" onClick={() => go("aws")}>☁️ Explore AWS ({aws.length})</button>}
              <p className="small"><b>{lit}</b>/{items.length} lit so far</p>
            </>
          )}
        </div>
        <label className="check small"><input type="checkbox" checked={spin} onChange={(e) => setSpin(e.target.checked)} /> Slow orbit</label>
      </div>

      <div className={`orbit ${spin ? "spin" : ""} ${mode === "aws" ? "aws" : ""}`} key={mode}>
        {rings.map(([r, label]) => (
          <div key={label} className={`orbit-ring ${r < 0.4 ? "r-core" : ""}`} style={{ width: `${r * 100}%`, height: `${r * 100}%` }}><span>{label}</span></div>
        ))}
        <div className="orbit-sun" onClick={() => mode === "aws" && go("all")}>{mode === "aws" ? "AWS" : "You"}</div>
        <Magnify selector=".planet" radius={110} max={0.45} className="orbit-layer">
          {placed.map((t, i) => (
            <button type="button" key={t.name}
              className={`planet ${t.done ? "lit" : ""} ${focus && focus !== keyOf(t) ? "faded" : ""} ${sel?.name === t.name ? "sel" : ""} ${mode === "all" && /^aws\b/i.test(t.name) ? "has-sub" : ""}`}
              style={{ left: `${t.x}%`, top: `${t.y}%`, ["--h" as string]: hue(keyOf(t)), ["--i" as string]: i, ["--pd" as string]: `${t.pd}px` }}
              onClick={() => setSel(sel?.name === t.name ? null : t)} onDoubleClick={() => mode === "all" && /^aws\b/i.test(t.name) && go("aws")} aria-label={t.name}>
              <span className="pl-ico">{iconFor(t.name)}</span>
              <span className="pl-name">{t.short}</span>
            </button>
          ))}
        </Magnify>
      </div>
    </div>
  );
}
