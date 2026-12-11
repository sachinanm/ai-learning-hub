import "server-only";
import { config } from "./config";

/** Two-way Google Calendar: read events into the dashboard, create events from the dashboard. */
export const GOOGLE_SCOPE = "https://www.googleapis.com/auth/calendar.events";

export const googleConfigured = () => !!(config.googleClientId && config.googleClientSecret);
export const googleConnected = () => googleConfigured() && !!config.googleRefreshToken;

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.googleClientId,
      client_secret: config.googleClientSecret,
      refresh_token: config.googleRefreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token refresh failed (${res.status})`);
  const j = await res.json();
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return cached.token;
}

export type GEvent = { id: string; title: string; date: string; time?: string; endTime?: string; link?: string; fromDashboard: boolean };

const fmtDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: config.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const fmtTime = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: config.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);

/** Events between two YYYY-MM-DD dates (inclusive start, exclusive end). Returns [] on any error so pages never break. */
export async function listGoogleEvents(fromISO: string, toISO: string): Promise<{ events: GEvent[]; error?: string }> {
  if (!googleConnected()) return { events: [] };
  try {
    const params = new URLSearchParams({
      timeMin: new Date(`${fromISO}T00:00:00Z`).toISOString(),
      timeMax: new Date(`${toISO}T00:00:00Z`).toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250",
    });
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(config.googleCalendarId)}/events?${params}`, {
      headers: { Authorization: `Bearer ${await accessToken()}` },
      cache: "no-store",
    });
    if (!res.ok) return { events: [], error: `Google Calendar error ${res.status}` };
    const items = ((await res.json()).items ?? []) as {
      id: string; summary?: string; htmlLink?: string; status?: string;
      start: { date?: string; dateTime?: string }; end: { date?: string; dateTime?: string };
      extendedProperties?: { private?: Record<string, string> };
    }[];
    return {
      events: items.filter((i) => i.status !== "cancelled").map((i) => {
        const s = i.start.dateTime ? new Date(i.start.dateTime) : null;
        const e = i.end.dateTime ? new Date(i.end.dateTime) : null;
        return {
          id: i.id,
          title: i.summary ?? "(no title)",
          date: s ? fmtDate(s) : i.start.date!,
          time: s ? fmtTime(s) : undefined,
          endTime: e ? fmtTime(e) : undefined,
          link: i.htmlLink,
          fromDashboard: i.extendedProperties?.private?.source === "ai-learning-hub",
        };
      }),
    };
  } catch (e) {
    return { events: [], error: (e as Error).message };
  }
}

/** Create an event in Google Calendar. Returns the Google event id, or null if not connected. */
export async function createGoogleEvent(ev: { title: string; date: string; time?: string; duration?: number; description?: string; link?: string }): Promise<string | null> {
  if (!googleConnected()) return null;
  let start: Record<string, string>, end: Record<string, string>;
  if (ev.time) {
    const [h, m] = ev.time.split(":").map(Number);
    const total = h * 60 + m + (ev.duration || 60);
    const endDay = new Date(`${ev.date}T00:00:00Z`);
    endDay.setUTCDate(endDay.getUTCDate() + Math.floor(total / 1440));
    const eh = Math.floor((total % 1440) / 60), em = total % 60;
    start = { dateTime: `${ev.date}T${ev.time}:00`, timeZone: config.timeZone };
    end = { dateTime: `${endDay.toISOString().slice(0, 10)}T${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}:00`, timeZone: config.timeZone };
  } else {
    const next = new Date(`${ev.date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    start = { date: ev.date };
    end = { date: next.toISOString().slice(0, 10) };
  }
  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(config.googleCalendarId)}/events`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      summary: ev.title,
      description: [ev.description, ev.link].filter(Boolean).join("\n\n") || undefined,
      start, end,
      extendedProperties: { private: { source: "ai-learning-hub" } },
    }),
  });
  if (!res.ok) throw new Error(`Google Calendar create failed (${res.status}): ${await res.text()}`);
  return (await res.json()).id as string;
}
