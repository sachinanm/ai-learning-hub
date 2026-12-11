import "server-only";
import { readFile } from "./store";
import { getWeeks, getWins } from "./vault";
import { getCerts, getDsa } from "./practice";
import { getGameMap } from "./gamemap";

/** Mentor-flagged wins: "- [ ] YYYY-MM-DD | Win | Category | Evidence". Ticked by the dashboard once logged. */
export const CANDIDATES_FILE = "07 Career/Win-Candidates.md";
export type Candidate = { win: string; category: string; evidence: string; date?: string; source: "mentor" | "auto"; line?: number; raw?: string; emoji: string };

const EMOJI: Record<string, string> = { Learning: "📘", Project: "🚀", Certification: "🎓", Content: "📣", Interview: "🎤", Career: "💼" };
const plainDay = (t: string) => t.replace(/\*\*/g, "").replace(/[`*_]/g, "").replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1");

export async function getCandidates(): Promise<Candidate[]> {
  const [md, wins, weeks, dsa, certs, game] = await Promise.all([readFile(CANDIDATES_FILE), getWins(), getWeeks(), getDsa(), getCerts(), getGameMap()]);
  const have = new Set(wins.map((w) => w.win.toLowerCase().trim()));
  const out: Candidate[] = [];
  (md ?? "").split(/\r?\n/).forEach((raw, line) => {
    const m = raw.match(/^\s*[-*]\s+\[ \]\s+(?:(\d{4}-\d{2}-\d{2})\s*\|\s*)?([^|]+?)\s*(?:\|\s*([^|]*?)\s*)?(?:\|\s*(.*?)\s*)?$/);
    if (!m) return;
    const category = m[3] || "Learning";
    out.push({ date: m[1], win: m[2], category, evidence: m[4] ?? "", source: "mentor", line, raw, emoji: EMOJI[category] ?? "🏆" });
  });
  // Auto suggestions from what is already ticked in the vault.
  for (const w of weeks) for (const o of w.items) {
    if (!o.done) continue;
    const day = o.text.match(/\(Day\s*(\d+)\)/i)?.[1];
    const quest = plainDay(o.text).match(/(Quest\s*\d+\s*[^·(]*?|Capstone\s*[^·(]*?|Big Project\s*\d+\s*[^·(]*?)(?:\s*\(|·|$)/i)?.[1]?.trim();
    const win = quest && /finish|✅|capstone/i.test(o.text) ? `Completed ${quest.replace(/\s+/g, " ")}${day ? ` (Day ${day})` : ""}` : day ? `Completed Day ${day} of the AI engineering journey` : "";
    if (win) out.push({ win, category: quest ? "Project" : "Learning", evidence: "", source: "auto", emoji: quest ? "⚔️" : "✅" });
  }
  const solved = dsa.reduce((a, p) => a + p.solved, 0);
  for (const n of [10, 25, 50, 100, 150]) if (solved >= n) out.push({ win: `Solved ${n} NeetCode problems`, category: "Learning", evidence: "", source: "auto", emoji: "🧩" });
  for (const c of certs) if (c.done) out.push({ win: `Earned ${c.name}`, category: "Certification", evidence: "", source: "auto", emoji: "🎓" });
  for (const l of game?.levels ?? []) if (l.skills.length && l.done === l.skills.length) out.push({ win: `Cleared Level ${l.n}: ${l.name} (${l.skills.length} skills)`, category: "Learning", evidence: "", source: "auto", emoji: l.emoji || "🏅" });
  const seen = new Set<string>();
  return out.filter((c) => { const k = c.win.toLowerCase().trim(); if (have.has(k) || seen.has(k)) return false; seen.add(k); return true; });
}
