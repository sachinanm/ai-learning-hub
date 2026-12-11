"use client";
import { useMemo, useState } from "react";
import Magnify from "./Magnify";
import { iconFor } from "@/lib/techicons";

type Tech = { name: string; short: string; cat: string; ring: "core" | "working" | "awareness" | "bonus"; level: string; why: string; group: string; cert: string; done: number; total: number };
const RING_LABEL = { core: "Core · use daily", working: "Working · can build", awareness: "Awareness · can explain", bonus: "Bonus · later" } as const;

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

  // Bands: each ring of the plan gets a band of the disc; crowded bands use 2-3 staggered tracks.
  const BANDS: Record<string, [number, number, number, string]> = mode === "aws"
    ? { c: [0.26, 0.42, 44, "concepts"], s: [0.52, 0.72, 42, "services"], m: [0.82, 0.97, 40, "more services"] }
    : { core: [0.26, 0.44, 44, "core"], working: [0.56, 0.75, 42, "working"], awareness: [0.86, 0.98, 40, "awareness · bonus"] };
  const bandOf = (t: Tech) => mode === "aws" ? (t.cat === "AWS Concepts" ? "c" : t.ring === "awareness" ? "m" : "s") : t.ring === "bonus" ? "awareness" : t.ring;
  const placed = useMemo(() => {
    const groups = new Map<string, Tech[]>();
    for (const t of items) groups.set(bandOf(t), [...(groups.get(bandOf(t)) ?? []), t]);
    const out: (Tech & { x: number; y: number; pd: number })[] = [];
    let k = 0;
    for (const [key, [r0, r1, pd]] of Object.entries(BANDS)) {
      const list = (groups.get(key) ?? []).sort((a, b) => (a.ring === "bonus" ? 1 : 0) - (b.ring === "bonus" ? 1 : 0) || cats.indexOf(keyOf(a)) - cats.indexOf(keyOf(b)));
      if (!list.length) continue;
      const need = pd + 40; // px per planet incl. its label
      let tracks = 1;
      for (; tracks < 2; tracks++) {
        const radii = Array.from({ length: tracks }, (_, j) => tracks === 1 ? (r0 + r1) / 2 : r0 + ((r1 - r0) * j) / (tracks - 1));
        if (radii.reduce((acc, r) => acc + Math.PI * r * 820, 0) >= list.length * need) break;
      }
      const radii = Array.from({ length: tracks }, (_, j) => tracks === 1 ? (r0 + r1) / 2 : r0 + ((r1 - r0) * j) / (tracks - 1));
      const sumR = radii.reduce((x, y) => x + y, 0);
      // Share planets between tracks by circumference.
      const counts = radii.map((r) => Math.floor((list.length * r) / sumR));
      for (let left = list.length - counts.reduce((x, y) => x + y, 0), j = tracks - 1; left > 0; left--, j = (j - 1 + tracks) % tracks) counts[j]++;
      let idx = 0;
      radii.forEach((r, j) => {
        const n = counts[j];
        const off = -90 + k * 11 + (j * 180) / Math.max(1, n);
        for (let i = 0; i < n; i++, idx++) {
          const a = ((off + (360 * i) / n) * Math.PI) / 180;
          out.push({ ...list[idx], x: 50 + Math.cos(a) * r * 50, y: 50 + Math.sin(a) * r * 50, pd });
        }
      });
      k++;
    }
    return out;
  }, [items, cats, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const rings = Object.values(BANDS).map(([r0, r1, , label]) => [r1 + 0.03 > 1 ? 1 : r1 + 0.03, label] as const).reverse();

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
          <div key={label} className={`orbit-ring ${r < 0.5 ? "r-core" : ""}`} style={{ width: `${r * 100}%`, height: `${r * 100}%` }}><span>{label}</span></div>
        ))}
        <div className="orbit-sun" onClick={() => mode === "aws" && go("all")}>{mode === "aws" ? "AWS" : "You"}</div>
        <Magnify selector=".planet" radius={110} max={0.45} className="orbit-layer">
          {placed.map((t, i) => (
            <button type="button" key={t.name}
              className={`planet ${t.done ? "lit" : ""} ${focus && focus !== keyOf(t) ? "faded" : ""} ${sel?.name === t.name ? "sel" : ""} ${mode === "all" && /^aws\b/i.test(t.name) ? "has-sub" : ""}`}
              style={{ left: `${t.x}%`, top: `${t.y}%`, ["--h" as string]: hue(keyOf(t)), ["--i" as string]: i, ["--pd" as string]: `${t.pd}px` }}
              onClick={() => setSel(sel?.name === t.name ? null : t)} onDoubleClick={() => mode === "all" && /^aws\b/i.test(t.name) && go("aws")} aria-label={t.name}>
              <span className="pl-ico">{iconFor(t.name)}</span>
              <span className="pl-name">{(t.short || t.name).length > 14 ? (t.short || t.name).split(/\s*[/(]|\s+or\s+|\s+\+\s+/)[0].slice(0, 14) : (t.short || t.name)}</span>
            </button>
          ))}
        </Magnify>
      </div>
    </div>
  );
}
