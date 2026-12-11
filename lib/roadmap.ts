import "server-only";
import matter from "gray-matter";
import { addDays, parseISO, todayISO, toISO } from "./dates";
import { parseTables, plain } from "./markdown";
import { readFile } from "./store";

/** The active plan. Default: the corrected 24-week path (2026-12-11). Override with ROADMAP_FILE / ROADMAP_START. */
export const CURRICULUM = process.env.ROADMAP_FILE ?? "01-Master-Roadmap/Deep Analysis & Corrected Path (2026-12-11).md";
const FALLBACK = "01-Master-Roadmap/Unified-Curriculum.md";

export type Phase = { name: string; fromWeek: number; toWeek: number; core: string; ml: string; interview: string; milestone: string; jarvis?: string; start: string; end: string };

const weeksOf = (s: string) => {
  const m = s.match(/(\d+)(?:\s*[–-]\s*(\d+))?/);
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : [0, 0];
};

export async function getRoadmap(today = todayISO()) {
  const md = (await readFile(CURRICULUM)) ?? (await readFile(FALLBACK)) ?? "";
  let start = process.env.ROADMAP_START ?? "";
  if (!start) {
    try {
      const d = matter(md).data["start-date"];
      if (d) start = d instanceof Date ? toISO(d) : String(d);
    } catch {}
  }
  if (!start) start = "2026-12-12";
  const tables = parseTables(md).filter((t) => /phase/i.test(t.headers[0] ?? ""));
  const jarvisT = tables.find((t) => t.headers.some((h) => /jarvis/i.test(h)));
  const t = tables.find((t) => t !== jarvisT);
  const hasWeeksCol = /weeks?/i.test(t?.headers[1] ?? "");
  const phases: Phase[] = (t?.rows ?? []).map((r) => {
    const name = plain(r[0]);
    const [fromWeek, toWeek] = hasWeeksCol ? weeksOf(plain(r[1] ?? "")) : weeksOf(name.match(/Weeks?\s+[\d–-\s]+/i)?.[0] ?? "");
    const c = hasWeeksCol ? r.slice(2) : r.slice(1);
    const jr = jarvisT?.rows.find((j) => weeksOf(plain(j[1] ?? ""))[0] === fromWeek);
    return {
      name: name.replace(/\s*\(.*\)\s*/, ""), fromWeek, toWeek,
      core: plain(c[0] ?? ""), ml: plain(c[1] ?? ""), interview: plain(c[2] ?? ""), milestone: plain(c[3] ?? ""),
      jarvis: jr ? plain(jr[2] ?? "") : undefined,
      start: addDays(start, (fromWeek - 1) * 7), end: addDays(start, toWeek * 7 - 1),
    };
  });
  const daysIn = Math.floor((parseISO(today).getTime() - parseISO(start).getTime()) / 864e5);
  const week = daysIn >= 0 ? Math.floor(daysIn / 7) + 1 : 0;
  const totalWeeks = Math.max(0, ...phases.map((p) => p.toWeek));
  const current = phases.find((p) => week >= p.fromWeek && week <= p.toWeek);
  return { start, week, day: daysIn + 1, totalWeeks, phases, current };
}
