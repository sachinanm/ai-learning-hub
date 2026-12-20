import "server-only";
import { readFile } from "./store";

export const CERT_FILE = "07 Career/Certification Roadmap (2026-12-11).md";
export const DSA_FILE = "00-Dashboard/DSA-Tracker.md";

/** NeetCode 150 patterns and problem counts (neetcode.io/roadmap). */
export const NEETCODE: [string, number, string][] = [
  ["Arrays & Hashing", 9, "🧮"], ["Two Pointers", 5, "👉"], ["Sliding Window", 6, "🪟"], ["Stack", 7, "🥞"], ["Binary Search", 7, "🔍"],
  ["Linked List", 11, "🔗"], ["Trees", 15, "🌳"], ["Tries", 3, "🔤"], ["Heap / Priority Queue", 7, "⛰️"], ["Backtracking", 9, "↩️"],
  ["Graphs", 13, "🕸️"], ["Advanced Graphs", 6, "🗺️"], ["1-D Dynamic Programming", 12, "📈"], ["2-D Dynamic Programming", 11, "🧊"],
  ["Greedy", 8, "🤑"], ["Intervals", 6, "📏"], ["Math & Geometry", 8, "📐"], ["Bit Manipulation", 7, "💡"],
];

export function dsaTemplate() {
  return ["---", "type: dsa-tracker", "---", "", "# DSA Tracker (NeetCode 150)", "", "> Updated by the dashboard Practice page. Format: `- Pattern: solved/total`. Safe to edit.", "",
    ...NEETCODE.map(([n, t]) => `- ${n}: 0/${t}`), ""].join("\n");
}

export type Pattern = { name: string; total: number; solved: number; icon: string };
export async function getDsa(): Promise<Pattern[]> {
  const md = (await readFile(DSA_FILE)) ?? "";
  const got = new Map<string, number>();
  for (const m of md.matchAll(/^\s*-\s+(.+?):\s*(\d+)\s*\/\s*(\d+)/gm)) got.set(m[1].trim(), Number(m[2]));
  return NEETCODE.map(([name, total, icon]) => ({ name, total, icon, solved: Math.min(total, got.get(name) ?? 0) }));
}

export type Cert = { line: number; raw: string; done: boolean; when: string; name: string; cost: string; why: string; optional: boolean; free: boolean; link: string };
/** Rows "| [ ] | When | Cert | Cost | Why |". Rows under a "## … Free Course …" heading are free course certificates (shown separately).
 *  The Cert cell may be a markdown link "[Name](https://…)": the URL becomes `link`. */
export async function getCerts(): Promise<Cert[]> {
  const md = (await readFile(CERT_FILE)) ?? "";
  const out: Cert[] = [];
  let free = false;
  md.split(/\r?\n/).forEach((raw, line) => {
    const h = raw.match(/^#{1,2}\s+(.*)/);
    if (h) { free = /free course/i.test(h[1]); return; }
    const m = raw.match(/^\|\s*\[([ xX])\]\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$/);
    if (!m) return;
    const when = m[2].replace(/\*/g, "");
    if (/^skip$/i.test(when.trim())) return;
    let name = m[3].replace(/\*\*/g, "");
    let link = "";
    const lk = name.match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/);
    if (lk) { link = lk[2]; name = name.replace(lk[0], lk[1]); }
    name = name.replace(/\s+at\s+academy\.claude\.com/i, "").replace(/\s*\(([^)]*Claude 101[^)]*)\)/, "");
    out.push({ line, raw, done: m[1] !== " ", when, name: name.trim(), cost: m[4], why: m[5].replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1").replace(/\*\*/g, ""), optional: /optional/i.test(when), free, link });
  });
  return out;
}
