"use client";
import { useEffect, useRef, useState } from "react";
import { getFocusStateFast, logFocusFast, saveFocusStateFast } from "@/app/(hub)/fast-actions";
import { celebrate } from "@/lib/celebrate";

const KEY = "hub.focusTimer.v2";
type State = {
  date: string; running: boolean; startedAt: number | null; accumulated: number; logged: number;
  onBreak: boolean; breakStartedAt: number | null; breakMs: number; breaks: number; nudgeMin: number; updatedAt?: number;
};
const fresh = (date: string, nudgeMin = 50): State => ({ date, running: false, startedAt: null, accumulated: 0, logged: 0, onBreak: false, breakStartedAt: null, breakMs: 0, breaks: 0, nudgeMin });
const hms = (ms: number) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const ms2 = (ms: number) => { const s = Math.floor(ms / 1000); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, "0")}`; };
const STAGES = ["🌰", "🌱", "🌿", "🪴", "🌳"];

/**
 * Day-long focus orb. The tree grows with today's total focus toward the daily goal and never resets during the day
 * (a new day starts fresh). Pause, or take a Break: a break auto-logs the focus since the last log, and
 * "Back to focus" resumes the same day. State lives in localStorage so it survives reloads.
 */
export default function FocusTimer({ today, targetHours, loggedHours = 0 }: { today: string; targetHours: number; loggedHours?: number }) {
  const [st, setSt] = useState<State>(fresh(today));
  const [now, setNow] = useState(() => Date.now());
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState("");
  const orbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
      const v1 = JSON.parse(localStorage.getItem("hub.focusTimer.v1") ?? "null") as { running: boolean; startedAt: number | null; accumulated: number } | null;
      if (saved && saved.date === today) setSt({ ...fresh(today), ...saved });
      else if (!saved && v1 && (v1.accumulated > 0 || v1.running)) {
        // Carry over a session from the old timer. If the ledger already holds at least that much today, treat it as logged.
        const total = v1.accumulated + (v1.running && v1.startedAt ? Date.now() - v1.startedAt : 0);
        const logged = loggedHours * 3_600_000 >= total - 360_000 ? total : 0;
        setSt({ ...fresh(today), running: v1.running, startedAt: v1.running ? Date.now() : null, accumulated: total, logged });
        localStorage.removeItem("hub.focusTimer.v1");
      } else setSt(fresh(today, saved?.nudgeMin ?? 50));
    } catch {}
    setLoaded(true);
  }, [today]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify(st)); }, [st, loaded]);

  // Shared state across devices: push local changes, adopt newer state from the vault.
  const synced = useRef(0);
  const [syncNote, setSyncNote] = useState("");
  useEffect(() => {
    if (!loaded || !st.updatedAt || st.updatedAt <= synced.current) return;
    synced.current = st.updatedAt;
    saveFocusStateFast(st as unknown as Record<string, unknown>).catch(() => ({ ok: false as const, error: "stale" })).then((r) => {
      if (!r.ok) return setSyncNote("⚠️ sync failed, kept on this device");
      setSyncNote("");
      const w = r.state as unknown as State;
      if (w.updatedAt && w.updatedAt > (st.updatedAt ?? 0)) { synced.current = w.updatedAt; setSt(w); }
    });
  }, [st, loaded]);
  useEffect(() => {
    if (!loaded) return;
    const pull = async () => {
      if (document.visibilityState !== "visible") return;
      let r: Awaited<ReturnType<typeof getFocusStateFast>>;
      try { r = await getFocusStateFast(); } catch { return setSyncNote("⚠️ app was updated, refresh the page to sync"); }
      if (!r.ok) return setSyncNote("⚠️ can't reach sync, refresh the page");
      const remote = (r.state ?? null) as unknown as State | null;
      setSt((cur) => {
        if (!remote || remote.date !== today) {
          // Nothing shared for today yet: this device publishes its state.
          return !cur.updatedAt && (cur.accumulated > 0 || cur.running || cur.onBreak) ? { ...cur, updatedAt: Date.now() } : cur;
        }
        if (!cur.updatedAt) {
          // This device has never synced: keep its session if it is the more active one.
          const work = (x: State) => x.accumulated + (x.running && x.startedAt ? Date.now() - x.startedAt : 0);
          if ((cur.running && !remote.running) || (!remote.running && work(cur) > work(remote))) return { ...cur, updatedAt: Date.now() };
        }
        if ((remote.updatedAt ?? 0) > (cur.updatedAt ?? 0)) { synced.current = remote.updatedAt ?? 0; return { ...fresh(today), ...remote }; }
        if (!cur.updatedAt && (cur.accumulated > 0 || cur.running)) return { ...cur, updatedAt: Date.now() }; // first device to sync pushes its state
        return cur;
      });
    };
    pull();
    const t = setInterval(pull, 8_000);
    const vis = () => pull();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", vis); };
  }, [loaded, today]);
  useEffect(() => {
    if (!st.running && !st.onBreak) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [st.running, st.onBreak]);

  const focus = st.accumulated + (st.running && st.startedAt ? now - st.startedAt : 0);
  const breakNow = st.onBreak && st.breakStartedAt ? now - st.breakStartedAt : 0;
  const target = targetHours * 3_600_000;
  // Today's total = hours already in the ledger (manual check-ins + earlier auto-logs) + timer time not logged yet.
  const dayMs = loggedHours * 3_600_000 + Math.max(0, focus - st.logged);
  const pct = dayMs / target;
  const stage = pct >= 1 ? "🍎" : STAGES[Math.min(STAGES.length - 1, Math.floor(pct * STAGES.length))];
  const level = 196 - Math.min(1, pct) * 172;
  const sinceLog = focus - st.logged;
  const stretch = st.running && st.startedAt ? now - st.startedAt : 0;
  const nudge = st.running && stretch >= st.nudgeMin * 60_000;

  const banked = (s: State) => s.accumulated + (s.running && s.startedAt ? Date.now() - s.startedAt : 0);
  const start = () => setSt((s) => ({
    ...s, updatedAt: Date.now(), running: true, startedAt: Date.now(), onBreak: false, breakStartedAt: null,
    breakMs: s.breakMs + (s.onBreak && s.breakStartedAt ? Date.now() - s.breakStartedAt : 0),
  }));
  const pause = () => setSt((s) => ({ ...s, updatedAt: Date.now(), running: false, startedAt: null, accumulated: banked(s) }));
  const log = async (amountMs: number) => {
    const hours = Math.round((amountMs / 3_600_000) * 100) / 100;
    if (hours < 0.05) return true;
    const r = await logFocusFast(hours);
    setMsg(r.ok ? `✓ Logged ${hours}h to today's check-in` : `⚠️ Could not log: ${r.error}`);
    return r.ok;
  };
  const takeBreak = async () => {
    const total = banked(st);
    const unlogged = total - st.logged;
    setSt((s) => ({ ...s, updatedAt: Date.now(), running: false, startedAt: null, accumulated: total, onBreak: true, breakStartedAt: Date.now(), breaks: s.breaks + 1 }));
    if (await log(unlogged)) setSt((s) => ({ ...s, logged: total, updatedAt: Date.now() }));
  };
  const finish = async () => {
    const total = banked(st);
    setSt((s) => ({ ...s, updatedAt: Date.now(), running: false, startedAt: null, accumulated: total, onBreak: false, breakStartedAt: null }));
    if (await log(total - st.logged)) { setSt((s) => ({ ...s, logged: total, updatedAt: Date.now() })); celebrate(orbRef.current, pct >= 1 ? "Goal reached! 🍎" : "Session logged ✓", pct >= 1); }
  };

  const state = st.onBreak ? "break" : st.running ? "running" : focus ? "paused" : "idle";
  return (
    <div className={`timer orb-timer ${st.running ? "running" : ""} ${st.onBreak ? "on-break" : ""} ${pct >= 1 ? "goal" : ""}`}>
      <div className="orb-wrap">
        <div className="orb" ref={orbRef}>
          <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden>
            <defs>
              <clipPath id="orbClip"><circle cx="100" cy="100" r="96" /></clipPath>
              <linearGradient id="orbWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--accent-2)" }} /><stop offset="1" style={{ stopColor: "var(--accent)" }} /></linearGradient>
            </defs>
            <g clipPath="url(#orbClip)">
              <rect width="200" height="200" className="orb-bg" />
              <g style={{ transform: `translateY(${loaded ? level : 196}px)` }} className="orb-level">
                <path className="wave w1" d="M0 8 Q 25 0 50 8 T 100 8 T 150 8 T 200 8 T 250 8 T 300 8 T 350 8 T 400 8 V 220 H 0 Z" fill="url(#orbWater)" />
                <path className="wave w2" d="M0 8 Q 25 16 50 8 T 100 8 T 150 8 T 200 8 T 250 8 T 300 8 T 350 8 T 400 8 V 220 H 0 Z" fill="url(#orbWater)" opacity=".55" />
              </g>
              {st.running && Array.from({ length: 6 }, (_, i) => <circle key={i} className="bubble-up" cx={30 + i * 28} cy="210" r={2 + (i % 3)} style={{ ["--d" as string]: `${i * 0.7}s` }} />)}
            </g>
            <circle cx="100" cy="100" r="96" className="orb-rim" />
          </svg>
          <div className="orb-center">
            <span className="orb-stage">{st.onBreak ? "☕" : stage}</span>
            <span className="orb-pct">{loaded ? Math.round(pct * 100) : 0}<small>%</small></span>
            <span className="orb-sub">{state === "break" ? `break ${ms2(breakNow)}` : state === "running" ? `focus ${ms2(stretch)}` : state === "paused" ? "paused" : "of today"}</span>
          </div>
        </div>
        <div className="orb-day">{loaded ? hms(dayMs) : "00:00:00"} <span>/ {targetHours}h today</span></div>
      </div>
      <div className="orb-side">
        {nudge && <div className="orb-nudge">⏰ {st.nudgeMin} min straight. Time for a break?</div>}
        <div className="orb-stats">
          <div><b>{Math.round(pct * 100)}%</b><span>of today&apos;s goal</span></div>
          <div><b>{st.breaks}</b><span>breaks{st.breakMs + breakNow > 0 ? ` · ${ms2(st.breakMs + breakNow)}` : ""}</span></div>
        </div>
        <div className="orb-goal"><i style={{ width: `${Math.min(1, pct) * 100}%` }} /></div>
        <div className="row orb-btns">
          {st.onBreak ? <button type="button" onClick={start}>▶ Back to focus</button>
            : st.running ? <><button type="button" onClick={takeBreak}>☕ Break</button><button type="button" className="ghost" onClick={pause}>⏸ Pause</button></>
            : <button type="button" onClick={start}>🌱 {focus ? "Resume" : "Start focus"}</button>}
        </div>
        {pct >= 1 && st.running && <div className="orb-nudge orb-goal-hit">🍎 Goal reached! Keep going (extra hours count) or finish for today.</div>}
        {(focus > 0 || st.running) && (
          <button type="button" className={pct >= 1 ? "finish-goal" : "ghost"} onClick={finish}>
            {pct >= 1 ? "🍎 " : "🏁 "}Finish{sinceLog >= 180_000 ? ` & log ${Math.round((sinceLog / 3_600_000) * 100) / 100}h` : ""}
          </button>
        )}
        <div className="seg small" role="group" aria-label="Break reminder">
          <span className="muted small" style={{ padding: "0 .4rem" }}>Remind me after</span>
          {[25, 50, 90].map((m) => <button key={m} type="button" className={st.nudgeMin === m ? "on" : ""} onClick={() => setSt((s) => ({ ...s, nudgeMin: m, updatedAt: Date.now() }))}>{m}m</button>)}
        </div>
        <div className="small muted">{syncNote || msg || "Synced across your devices. A break logs your focus time automatically."}</div>
      </div>
    </div>
  );
}
