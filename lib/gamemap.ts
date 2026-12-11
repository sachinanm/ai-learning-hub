import "server-only";
import matter from "gray-matter";
import { addDays, parseISO, todayISO, toISO } from "./dates";
import { plain } from "./markdown";
import { readFile } from "./store";

/** Gamified roadmap file (levels, bosses, badges, skill checkboxes). See CLAUDE.md "Vault file contract". */
export const GAME_MAP = process.env.GAME_MAP_FILE ?? "01-Master-Roadmap/Game-Map.md";

export const AREAS = [
  "Python", "DSA", "Backend", "LLM", "RAG", "Agents", "Evals",
  "AI System Design", "AI Security", "Deployment", "ML", "Cloud", "Career",
] as const;

/** Stable colour per area (hue), used for tiles and the radar. */
export const AREA_HUE: Record<string, number> = {
  Python: 48, DSA: 200, Backend: 160, LLM: 265, RAG: 300, Agents: 330, Evals: 20,
  "AI System Design": 185, "AI Security": 0, Deployment: 120, ML: 230, Cloud: 35, Career: 90,
};
export const hueOf = (area: string) => AREA_HUE[area] ?? 250;

export type Skill = { line: number; raw: string; done: boolean; star: boolean; name: string; area: string; note: string; ex: string; link: string };
export type Level = {
  n: number; name: string; fromWeek: number; toWeek: number; start: string; end: string;
  emoji: string; goal: string; quests: { name: string; done: string }[]; boss: string; bossDone: string; badge: string; skills: Skill[];
  state: "cleared" | "current" | "locked"; done: number;
};
export type GameMap = { file: string; start: string; week: number; day: number; levels: Level[]; current?: Level; areas: { area: string; done: number; total: number }[] };

const SKILL = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/;

export function parseGameMap(md: string, today = todayISO(), file = GAME_MAP): GameMap | null {
  if (!/^##\s+Level\s+\d+/im.test(md)) return null;
  const fm = matter(md).data as Record<string, unknown>;
  const sd = fm["start-date"];
  const start = sd instanceof Date ? toISO(sd) : sd ? String(sd) : process.env.ROADMAP_START ?? "2026-12-12";
  const lines = md.split(/\r?\n/);
  const levels: Level[] = [];
  let cur: Level | null = null;
  lines.forEach((raw, i) => {
    const h = raw.match(/^##\s+Level\s+(\d+)\s*[·:\-–|]\s*(.+?)(?:\s*[·|]\s*Weeks?\s*(\d+)(?:\s*[–-]\s*(\d+))?)?\s*$/i);
    if (h) {
      const from = Number(h[3] ?? 0), to = Number(h[4] ?? h[3] ?? 0);
      cur = {
        n: Number(h[1]), name: plain(h[2]).trim(), fromWeek: from, toWeek: to,
        start: from ? addDays(start, (from - 1) * 7) : "", end: to ? addDays(start, to * 7 - 1) : "",
        emoji: "", goal: "", quests: [], boss: "", bossDone: "", badge: "", skills: [], state: "locked", done: 0,
      };
      levels.push(cur);
      return;
    }
    if (/^#{1,2}\s/.test(raw)) { cur = null; return; }
    if (!cur) return;
    const L: Level = cur;
    const kv = raw.match(/^\s*(?:[-*]\s+)?(emoji|goal|boss|badge|quest|project)\s*:\s*(.+)$/i);
    if (kv) {
      const k = kv[1].toLowerCase(), v = kv[2].trim();
      if (k === "quest" || k === "project") { const [q, d] = v.split(/\s+[—–]\s+|\s+-\s+/); L.quests.push({ name: plain(q ?? v), done: plain(d ?? "") }); }
      else if (k === "boss") { const [b, d] = v.split(/\s+[—–]\s+|\s+-\s+/); L.boss = plain(b ?? v); L.bossDone = plain(d ?? ""); }
      else if (k === "emoji") L.emoji = v; else if (k === "goal") L.goal = plain(v); else L.badge = plain(v);
      return;
    }
    const s = raw.match(SKILL);
    if (s) {
      let body = s[2];
      const star = /^\s*★/.test(body);
      body = body.replace(/^\s*★\s*/, "");
      const am = body.match(/\[([^\]]+)\]/);
      const area = am ? am[1].trim() : "Other";
      if (am) body = body.replace(am[0], "");
      let link = "";
      const lm = body.match(/\s*\|\s*link\s*:\s*(https?:\/\/\S+)/i);
      if (lm) { link = lm[1]; body = body.replace(lm[0], ""); }
      let ex = "";
      const exm = body.match(/\s*\|\s*ex(?:ercise)?\s*:\s*(.+)$/i);
      if (exm) { ex = plain(exm[1]).trim(); body = body.slice(0, exm.index); }
      const [name, ...rest] = plain(body).split(/:\s+/);
      L.skills.push({ line: i, raw, done: s[1] !== " ", star, name: name.trim(), area, note: rest.join(": ").trim(), ex, link: link || learnLink(name.trim(), area) });
    }
  });

  const daysIn = Math.floor((parseISO(today).getTime() - parseISO(start).getTime()) / 864e5);
  const week = daysIn >= 0 ? Math.floor(daysIn / 7) + 1 : 0;
  let current: Level | undefined;
  for (const l of levels) {
    l.done = l.skills.filter((s) => s.done).length;
    const allDone = l.skills.length > 0 && l.done === l.skills.length;
    if (allDone || (l.toWeek && week > l.toWeek)) l.state = "cleared";
    else if (!current) { l.state = "current"; current = l; }
  }
  if (!current) current = levels.at(-1);

  const by = new Map<string, { done: number; total: number }>();
  for (const s of levels.flatMap((l) => l.skills)) {
    const a = by.get(s.area) ?? { done: 0, total: 0 };
    a.total++; if (s.done) a.done++;
    by.set(s.area, a);
  }
  const areas = [...by].map(([area, v]) => ({ area, ...v }))
    .sort((a, b) => (AREAS.indexOf(a.area as never) + 99) % 99 - (AREAS.indexOf(b.area as never) + 99) % 99);
  return { file, start, week, day: daysIn + 1, levels, current, areas };
}

export async function getGameMap(today = todayISO()) {
  const md = await readFile(GAME_MAP);
  return md ? parseGameMap(md, today) : null;
}

/** Default "learn this" link when the skill line has no `| link:` of its own. */
export function learnLink(name: string, area: string): string {
  const q = (t: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(t)}`;
  if (area === "DSA") return /neetcode/i.test(name) ? "https://neetcode.io/roadmap" : `https://neetcode.io/practice?search=${encodeURIComponent(name)}`;
  if (area === "Python") return q(`${name} python krish naik`);
  if (area === "ML") return q(`${name} krish naik`);
  if (area === "Cloud") return q(`${name} aws`);
  return q(`${name} explained ${area === "Career" ? "" : "AI engineering"}`.trim());
}
