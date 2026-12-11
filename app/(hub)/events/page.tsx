import Link from "next/link";
import Flash from "@/components/Flash";
import MonthCalendar from "@/components/MonthCalendar";
import { monthDays } from "@/lib/calendar";
import { getLedger, getWeeks, ledgerStats } from "@/lib/vault";
import { config, paths } from "@/lib/config";
import { prettyDate, todayISO } from "@/lib/dates";
import { getEvents } from "@/lib/events";
import { addEventAction } from "../actions";

const KINDS = ["study", "mock-interview", "deadline", "meetup", "post", "application", "other"];

export default async function Events({ searchParams }: { searchParams: Promise<{ saved?: string; m?: string }> }) {
  const { saved, m } = await searchParams;
  const today = todayISO();
  const month = /^\d{4}-\d{2}$/.test(m ?? "") ? m! : today.slice(0, 7);
  const [events, weeks, ledger] = await Promise.all([getEvents(), getWeeks(), getLedger()]);
  const days = await monthDays(month, weeks, ledgerStats(ledger, today).byDay);
  const upcoming = events.filter((e) => e.data.date! >= today);
  const past = events.filter((e) => e.data.date! < today).reverse().slice(0, 15);
  const feed = config.calendarToken ? `/api/calendar?token=${config.calendarToken}` : null;

  const Item = ({ e }: { e: (typeof events)[number] }) => (
    <li>
      <strong>{e.data.title ?? e.name}</strong> <span className="badge">{e.data.kind}</span>
      <div className="muted small">
        {prettyDate(e.data.date!)} {e.data.time && `· ${e.data.time}`} {e.data.duration ? `· ${e.data.duration} min` : ""}
        {e.data.link && <> · <a href={e.data.link} target="_blank" rel="noreferrer">link</a></>}
        {" · "}<Link href={`/vault?p=${encodeURIComponent(e.path)}`}>note</Link>
      </div>
    </li>
  );

  return (
    <>
      <div className="page-head"><div><h1>Events</h1><p className="muted">Study blocks, mock interviews, deadlines and posts. Saved in <code>{paths.events}/</code>.</p></div></div>
      <Flash msg={saved} />
      <section className="card" style={{ marginBottom: "1rem" }}>
        <MonthCalendar month={month} today={today} days={days} target={config.dailyTargetHours} linkBase="/events?m=" />
      </section>
      <div className="grid two">
        <section className="card">
          <h2>New event</h2>
          <form action={addEventAction} className="stack">
            <label>Title<input name="title" required placeholder="Mock interview: AI-01 stateful service" /></label>
            <div className="row">
              <label>Date<input type="date" name="date" required defaultValue={today} /></label>
              <label>Time<input type="time" name="time" defaultValue="20:00" /></label>
              <label>Minutes<input type="number" name="duration" defaultValue={60} min={5} step={5} /></label>
            </div>
            <div className="row">
              <label>Kind<select name="kind">{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
              <label>Link<input name="link" placeholder="Meet / Zoom / URL" /></label>
            </div>
            <label>Notes<textarea name="notes" /></label>
            <button>Add event</button>
          </form>
          <p className="muted small" style={{ marginTop: "1rem" }}>
            {feed ? <>Calendar feed (subscribe in Google Calendar → &quot;From URL&quot;): <code>{feed}</code> on this site&apos;s domain.</> : "Set CALENDAR_TOKEN to get a subscribable calendar (.ics) feed."}
          </p>
        </section>
        <section className="card">
          <h2>Upcoming</h2>
          <ul className="list">{upcoming.map((e) => <Item key={e.path} e={e} />)}{!upcoming.length && <li className="muted">Nothing upcoming.</li>}</ul>
          {past.length > 0 && (<><h3 style={{ marginTop: "1rem" }}>Recent</h3><ul className="list">{past.map((e) => <Item key={e.path} e={e} />)}</ul></>)}
        </section>
      </div>
    </>
  );
}
