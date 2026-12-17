import "server-only";
import type { DayInfo } from "@/components/MonthCalendar";
import { addDays } from "./dates";
import { getEvents } from "./events";
import { plain } from "./markdown";
import { objectiveFor, type Week } from "./vault";

/** Build per-day info for a month grid (6 weeks around the month). */
export async function monthDays(month: string, weeks: Week[], byDay: Map<string, number>) {
  const events = await getEvents();
  const days: Record<string, DayInfo> = {};
  const start = addDays(`${month}-01`, -7);
  for (let i = 0; i < 50; i++) {
    const d = addDays(start, i);
    const o = objectiveFor(weeks, d);
    days[d] = {
      hours: byDay.get(d),
      objective: o ? plain(o.text).replace(/^\w{3} \w{3} \d{1,2}\s*(\([^)]*\))?:?\s*/, "") : undefined,
      objectiveDone: o?.done,
      objectiveMissed: o?.missed,
      raw: o?.text,
      dayN: o ? Number(o.text.match(/\(Day\s*(\d+)\)/i)?.[1] ?? 0) || undefined : undefined,
      events: [],
    };
  }
  for (const e of events) {
    const d = String(e.data.date);
    if (days[d]) days[d].events!.push({ title: e.data.title ?? e.name, kind: e.data.kind, time: e.data.time });
  }
  return days;
}
