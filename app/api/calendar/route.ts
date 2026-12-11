import { config } from "@/lib/config";
import { addDays, zonedToUtc } from "@/lib/dates";
import { getEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Subscribable iCalendar feed: /api/calendar?token=CALENDAR_TOKEN */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!config.calendarToken || token !== config.calendarToken) return new Response("Not found", { status: 404 });
  const events = await getEvents();
  const now = fmt(new Date());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI Learning Hub//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:AI Learning Hub"];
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
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
