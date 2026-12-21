import { config } from "@/lib/config";
import { addDays, zonedToUtc } from "@/lib/dates";
import { getEvents } from "@/lib/events";
import { getLedger, getWeeks, ledgerStats } from "@/lib/vault";
import { buildSchedule } from "@/lib/schedule";
import { dayTheme } from "@/lib/daytheme";
import { todayISO } from "@/lib/dates";

/** RFC 5545 line folding at 75 octets. */
const fold = (l: string) => { const b = Buffer.from(l); if (b.length <= 75) return l; const out: string[] = []; let cur = ""; for (const ch of l) { if (Buffer.byteLength(cur + ch) > (out.length ? 74 : 75)) { out.push(cur); cur = ""; } cur += ch; } out.push(cur); return out.join("\r\n "); };

export const dynamic = "force-dynamic";

const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Subscribable iCalendar feed: /api/calendar?token=CALENDAR_TOKEN */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!config.calendarToken || token !== config.calendarToken) return new Response("Not found", { status: 404 });
  const [events, weeks] = await Promise.all([getEvents(), getWeeks()]);
  const now = fmt(new Date());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Questline//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Questline"];
  for (const e of events) {
    const d = e.data;
    lines.push("BEGIN:VEVENT", `UID:${encodeURIComponent(e.path)}@ai-learning-hub`, `DTSTAMP:${now}`, `SUMMARY:${esc(d.title ?? e.name)}`);
    if (d.time) {
      const start = zonedToUtc(d.date!, d.time);
      const end = new Date(start.getTime() + (Number(d.duration) || 60) * 60000);
      lines.push(`DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d.date!.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(d.date!, 1).replace(/-/g, "")}`);
    }
    const desc = [d.kind && `Kind: ${d.kind}`, e.body.replace(/^#.*\n/, "").trim()].filter(Boolean).join("\n");
    if (desc) lines.push(`DESCRIPTION:${esc(desc)}`);
    if (d.link) lines.push(`URL:${d.link}`);
    lines.push("END:VEVENT");
  }
  // Daily plan from Weekly-Objectives as all-day events (from 2 weeks ago to ~4 months ahead).
  const base = todayISO();
  const sched = buildSchedule(weeks, ledgerStats(await getLedger(), base).byDay, base);
  for (let i = -14; i < 120; i++) {
    const day = addDays(base, i);
    const slot = sched.slots.get(day);
    if (!slot) continue;
    if (slot.state === "missed" && !slot.o) {
      lines.push("BEGIN:VEVENT", `UID:plan-${day}@questline`, `DTSTAMP:${now}`, `SUMMARY:${esc("❌ Missed (plan shifted)")}`, `DTSTART;VALUE=DATE:${day.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(day, 1).replace(/-/g, "")}`, "TRANSP:TRANSPARENT", "END:VEVENT");
      continue;
    }
    const o = { ...slot.o!, done: slot.state === "done" || !!slot.o!.done, missed: slot.state === "missed" };
    const th = dayTheme(o.text);
    const n = o.text.match(/\(Day\s*(\d+)\)/i)?.[1];
    lines.push("BEGIN:VEVENT", `UID:plan-${day}@questline`, `DTSTAMP:${now}`, `SUMMARY:${esc(o.missed ? `❌ ${n ? `Day ${n}: ` : ""}Missed (plan shifted)` : `${o.done ? "✅" : th.emoji} ${n ? `Day ${n}: ` : ""}${th.title}`)}`,
      `DTSTART;VALUE=DATE:${day.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(day, 1).replace(/-/g, "")}`, "TRANSP:TRANSPARENT",
      `DESCRIPTION:${esc(th.parts.map((p) => `${p.icon} ${p.text}`).join("\n"))}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
