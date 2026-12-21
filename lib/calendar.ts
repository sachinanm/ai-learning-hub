import "server-only";
import type { DayInfo } from "@/components/MonthCalendar";
import { addDays } from "./dates";
import { getEvents } from "./events";
import { plain } from "./markdown";
import { buildSchedule } from "./schedule";
import { type Week } from "./vault";
import { todayISO } from "./dates";

/** Build per-day info for a month grid (6 weeks around the month). */
export async function monthDays(month: string, weeks: Week[], byDay: Map<string, number>) {
  const events = await getEvents();
  const days: Record<string, DayInfo> = {};
  const start = addDays(`${month}-01`, -7);
  const sched = buildSchedule(weeks, byDay, todayISO());
  for (let i = 0; i < 50; i++) {
    const d = addDays(start, i);
    const slot = sched.slots.get(d);
    const o = slot?.o;
    days[d] = {
      hours: byDay.get(d),
      objective: !o && slot?.state === "missed" ? "Missed" : o ? plain(o.text).replace(/^\w{3} \w{3} \d{1,2}\s*(\([^)]*\))?:?\s*/, "") : undefined,
      objectiveDone: slot?.state === "done" || (slot?.state === "today" && o?.done),
      objectiveMissed: slot?.state === "missed",
      autoDone: slot?.state === "done" && slot.auto,
      raw: o?.text ?? (slot?.state === "missed" ? "❌ Missed" : undefined),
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
