"use client";
import { useEffect, useState } from "react";

const KEY = "hub.focusTimer.v1";
type State = { running: boolean; startedAt: number | null; accumulated: number; date: string };

const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

/**
 * Study session timer. State lives in localStorage so it survives reloads and a locked phone.
 * "Use in check-in" writes the rounded hours into the check-in form's Hours field.
 */
export default function FocusTimer({ today, targetHours }: { today: string; targetHours: number }) {
  const [st, setSt] = useState<State>({ running: false, startedAt: null, accumulated: 0, date: today });
  const [now, setNow] = useState(() => Date.now());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
      if (saved) setSt(saved);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify(st)); }, [st, loaded]);
  useEffect(() => {
    if (!st.running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [st.running]);

  const elapsed = st.accumulated + (st.running && st.startedAt ? now - st.startedAt : 0);
  const hours = Math.round((elapsed / 3_600_000) * 4) / 4; // nearest 15 min
  const pct = Math.min(1, elapsed / (targetHours * 3_600_000));
  // Pomodoro cue: every 50 minutes of focus, suggest a 10-minute break.
  const block = Math.floor(elapsed / (50 * 60_000));

  const start = () => setSt((s) => ({ ...s, running: true, startedAt: Date.now() }));
  const pause = () => setSt((s) => ({ ...s, running: false, startedAt: null, accumulated: s.accumulated + (s.startedAt ? Date.now() - s.startedAt : 0) }));
  const reset = () => setSt({ running: false, startedAt: null, accumulated: 0, date: today });
  const use = () => {
    pause();
    const input = document.querySelector<HTMLInputElement>('form input[name="hours"]');
    if (input) {
      input.closest("details")?.setAttribute("open", "");
      input.value = String(Math.max(0.25, hours));
      input.focus();
      input.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className={`timer ${st.running ? "running" : ""}`}>
      <div className="timer-face" style={{ background: `conic-gradient(from 0deg, var(--accent), var(--accent-2) ${pct * 360}deg, var(--heat-0) 0)` }}>
        <div className="timer-inner">
          <div className="timer-time">{loaded ? fmt(elapsed) : "00:00:00"}</div>
          <div className="muted small">{st.running ? "focusing…" : elapsed ? "paused" : "ready"}</div>
        </div>
      </div>
      <div className="stack" style={{ flex: 1 }}>
        <div className="row" style={{ alignItems: "center" }}>
          {st.running ? <button type="button" onClick={pause}>⏸ Pause</button> : <button type="button" onClick={start}>▶ {elapsed ? "Resume" : "Start focus"}</button>}
          <button type="button" className="ghost" onClick={use} disabled={!elapsed}>Use {Math.max(0.25, hours)}h in check-in</button>
        </div>
        <div className="row small muted" style={{ alignItems: "center" }}>
          <span>{block > 0 ? `☕ ${block} focus block${block > 1 ? "s" : ""} done. Take 10 min after each 50.` : "Tip: 50 min focus, 10 min break."}</span>
          {elapsed > 0 && <button type="button" className="ghost small" style={{ flex: "0 0 auto" }} onClick={reset}>Reset</button>}
        </div>
      </div>
    </div>
  );
}
