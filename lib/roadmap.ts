import "server-only";
import matter from "gray-matter";
import { addDays, parseISO, todayISO, toISO } from "./dates";
import { parseTables, plain } from "./markdown";
import { readFile } from "./store";

export const CURRICULUM = "01-Master-Roadmap/Unified-Curriculum.md";

export type Phase = { name: string; fromWeek: number; toWeek: number; core: string; ml: string; interview: string; milestone: string; start: string; end: string };

export async function getRoadmap(today = todayISO()) {
  const md = (await readFile(CURRICULUM)) ?? "";
  let start = "2026-12-06";
  try {
    const d = matter(md).data["start-date"];
    if (d) start = d instanceof Date ? toISO(d) : String(d);
  } catch {}
  const t = parseTables(md).find((t) => /phase/i.test(t.headers[0] ?? ""));
  const phases: Phase[] = (t?.rows ?? []).map((r) => {
    const name = plain(r[0]);
    const m = name.match(/Weeks?\s+(\d+)(?:\s*[–-]\s*(\d+))?/i);
    const fromWeek = m ? Number(m[1]) : 0;
    const toWeek = m ? Number(m[2] ?? m[1]) : 0;
    return {
      name: name.replace(/\s*\(.*\)\s*/, ""), fromWeek, toWeek,
      core: plain(r[1] ?? ""), ml: plain(r[2] ?? ""), interview: plain(r[3] ?? ""), milestone: plain(r[4] ?? ""),
      start: addDays(start, (fromWeek - 1) * 7), end: addDays(start, toWeek * 7 - 1),
    };
  });
  const daysIn = Math.floor((parseISO(today).getTime() - parseISO(start).getTime()) / 864e5);
  const week = daysIn >= 0 ? Math.floor(daysIn / 7) + 1 : 0;
  const totalWeeks = Math.max(0, ...phases.map((p) => p.toWeek));
  const current = phases.find((p) => week >= p.fromWeek && week <= p.toWeek);
  return { start, week, day: daysIn + 1, totalWeeks, phases, current };
}
