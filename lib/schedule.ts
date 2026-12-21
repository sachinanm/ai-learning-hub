import { addDays } from "./dates";
import { objectiveFor, type Objective, type Week } from "./vault";

/**
 * The live schedule: the plan in Weekly-Objectives, adjusted to what really happened.
 * - A past day with learning hours logged (or its own plan day ticked, before any slide) is done: it uses up the next plan day, crossed off ✅ automatically.
 * - A past day with no hours and nothing ticked is missed ❌, and the rest of the plan slides forward by one day.
 * - From today on, the remaining plan days are laid out one per day in their original order.
 * The vault file is never rewritten; the original dates only decide the order.
 */
export type Slot = { date: string; o?: Objective; state: "done" | "missed" | "today" | "planned"; auto?: boolean; planned?: string };
export type Schedule = { slots: Map<string, Slot>; shift: number; missedRecent: string[] };

export function buildSchedule(weeks: Week[], byDay: Map<string, number>, today: string): Schedule {
  const slots = new Map<string, Slot>();
  const starts = weeks.map((w) => w.start).filter(Boolean).sort() as string[];
  const ends = weeks.map((w) => w.end).filter(Boolean).sort() as string[];
  if (!starts.length) return { slots, shift: 0, missedRecent: [] };
  const first = starts[0], last = ends[ends.length - 1] ?? starts[0];
  const items: { date: string; o: Objective }[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) { const o = objectiveFor(weeks, d); if (o) items.push({ date: d, o }); }
  const markers = new Map(items.filter((x) => x.o.missed).map((x) => [x.date, x.o]));
  const queue = items.filter((x) => !x.o.missed);
  const hours = (d: string) => byDay.get(d) ?? 0;
  let qi = 0;
  const begin = items[0]?.date ?? first;
  const missedRecent: string[] = [];
  for (let d = begin; d < today; d = addDays(d, 1)) {
    const next = queue[qi];
    if (!next) break;
    if (markers.has(d) && hours(d) <= 0) { slots.set(d, { date: d, o: markers.get(d), state: "missed" }); missedRecent.push(d); continue; }
    // Hours logged are the proof of a past day. A tick counts on its own only while the plan hasn't slid yet
    // (otherwise ticking today's mission would back-fill an old missed day).
    if (hours(d) > 0 || (next.o.done && next.date === d && !missedRecent.length)) { slots.set(d, { date: d, o: next.o, state: "done", auto: !next.o.done, planned: next.date }); qi++; }
    else { slots.set(d, { date: d, state: "missed", planned: next.date }); missedRecent.push(d); }
  }
  // Today marked missed on purpose (❌ line for today, nothing logged): plan resumes tomorrow.
  let d = today;
  if (markers.has(today) && hours(today) <= 0) { slots.set(today, { date: today, o: markers.get(today), state: "missed" }); d = addDays(today, 1); }
  const todayItem = queue[qi];
  for (; qi < queue.length; qi++, d = addDays(d, 1)) slots.set(d, { date: d, o: queue[qi].o, state: d === today ? "today" : "planned", planned: queue[qi].date });
  const at = todayItem ? [...slots.values()].find((s) => s.o === todayItem.o && s.state !== "done")?.date : undefined;
  const shift = todayItem && at ? Math.round((Date.parse(at) - Date.parse(todayItem.date)) / 864e5) : 0;
  return { slots, shift, missedRecent: missedRecent.filter((x) => x >= addDays(today, -14)) };
}
