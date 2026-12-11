import "server-only";
import { plain } from "./markdown";
import { readFile } from "./store";
import type { Skill } from "./gamemap";

export const TECH_STACK = process.env.TECH_STACK_FILE ?? "01-Master-Roadmap/Tech-Stack.md";
export const RINGS = ["core", "working", "awareness", "bonus"] as const;
export type Ring = (typeof RINGS)[number];
export type Tech = { name: string; short: string; cat: string; ring: Ring; level: string; why: string; group: string; cert: string; done: number; total: number };

const STOP = new Set(["raw", "custom", "open", "models", "model", "patterns", "message", "agent", "with", "and", "the", "for", "api", "apis", "weight", "skills", "loop", "calling", "search", "harness", "protocol"]);
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9.+#]+/).filter((w) => w.length >= 3 && !STOP.has(w));

/** Parses "## Category" + "- Name · ring: core · level: 3 · why: …" lines, and links each tool to roadmap skills by keyword. */
export function parseTechStack(md: string, skills: Skill[]): Tech[] {
  const out: Tech[] = [];
  let cat = "";
  for (const raw of md.split(/\r?\n/)) {
    const h = raw.match(/^##\s+(.+)$/);
    if (h) { cat = plain(h[1]).trim(); continue; }
    const li = raw.match(/^\s*[-*]\s+(.+)$/);
    if (!li || !cat) continue;
    const parts = li[1].split(/\s+·\s+/);
    const kv: Record<string, string> = {};
    for (const p of parts.slice(1)) { const m = p.match(/^(\w+):\s*(.*)$/); if (m) kv[m[1].toLowerCase()] = m[2].trim(); }
    if (!kv.ring) continue;
    const name = plain(parts[0]).trim();
    const ring = (RINGS as readonly string[]).includes(kv.ring.toLowerCase()) ? (kv.ring.toLowerCase() as Ring) : "awareness";
    const short = name.replace(/\s*\(.*\)\s*/g, " ").replace(/:.*$/, "").replace(/\s+/g, " ").trim().slice(0, 26);
    const keys = words(name.replace(/\(.*\)/, "")).concat(words((name.match(/\((.*)\)/)?.[1] ?? "")).slice(0, 3));
    const hits = keys.length ? skills.filter((s) => { const t = `${s.name} ${s.note} ${s.ex}`.toLowerCase(); return keys.some((k) => t.includes(k)); }) : [];
    out.push({ name, short, cat, ring, level: kv.level ?? "", why: plain(kv.why ?? ""), group: kv.group ?? "", cert: kv.cert ?? "", done: hits.filter((s) => s.done).length, total: hits.length });
  }
  return out;
}

export async function getTechStack(skills: Skill[]) {
  const md = await readFile(TECH_STACK);
  return md ? parseTechStack(md, skills) : null;
}
