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

  const blockPct = (elapsed % (50 * 60_000)) / (50 * 60_000);
  const sec = Math.floor(elapsed / 1000) % 60;
  const RINGS = [
    { r: 92, w: 14, v: blockPct, c1: "#ff4f7b", c2: "#ff9a5a", label: "Block" },
    { r: 74, w: 14, v: pct, c1: "#7ee04e", c2: "#1fd1a5", label: "Goal" },
    { r: 56, w: 14, v: Math.min(1, block / 4), c1: "#3fb8ff", c2: "#6c63e0", label: "Blocks" },
  ];
  const mm = Math.floor(elapsed / 60000), ss = String(sec).padStart(2, "0");

  return (
    <div className={`timer watch ${st.running ? "running" : ""}`}>
      <div className="watch-face">
        <svg viewBox="0 0 220 220" width="220" height="220" aria-hidden>
          <defs>
            {RINGS.map((g, i) => <linearGradient key={i} id={`wg${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={g.c1} /><stop offset="1" stopColor={g.c2} /></linearGradient>)}
          </defs>
          {Array.from({ length: 60 }, (_, i) => {
            const a = (i / 60) * Math.PI * 2 - Math.PI / 2, r1 = 106, r2 = i % 5 ? 103 : 100;
            return <line key={i} x1={110 + Math.cos(a) * r1} y1={110 + Math.sin(a) * r1} x2={110 + Math.cos(a) * r2} y2={110 + Math.sin(a) * r2} className={`tick ${st.running && i === sec ? "on" : ""} ${i < sec && st.running ? "past" : ""}`} />;
          })}
          {RINGS.map((g, i) => {
            const C = 2 * Math.PI * g.r;
            return (
              <g key={i}>
                <circle cx="110" cy="110" r={g.r} fill="none" stroke={g.c1} strokeOpacity=".16" strokeWidth={g.w} />
                <circle cx="110" cy="110" r={g.r} fill="none" stroke={`url(#wg${i})`} strokeWidth={g.w} strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0.002, g.v))} transform="rotate(-90 110 110)" className="watch-arc" />
              </g>
            );
          })}
        </svg>
        <div className="watch-center">
          <div className="watch-time">{loaded ? (elapsed >= 3_600_000 ? fmt(elapsed).slice(0, 5) : `${String(mm).padStart(2, "0")}:${ss}`) : "00:00"}</div>
          <div className="watch-state">{st.running ? "● focusing" : elapsed ? "paused" : "ready"}</div>
        </div>
      </div>
      <div className="watch-side">
        <div className="watch-legend">
          <span style={{ ["--c" as string]: "#ff4f7b" }}><i />Block <b>{Math.round(blockPct * 50)}/50m</b></span>
          <span style={{ ["--c" as string]: "#2fd17c" }}><i />Goal <b>{Math.round(pct * 100)}%</b></span>
          <span style={{ ["--c" as string]: "#3fb8ff" }}><i />Blocks <b>{block}/4</b></span>
        </div>
        <div className="row" style={{ alignItems: "center" }}>
          {st.running ? <button type="button" onClick={pause}>⏸ Pause</button> : <button type="button" onClick={start}>▶ {elapsed ? "Resume" : "Start focus"}</button>}
          {elapsed > 0 && <button type="button" className="ghost small" style={{ flex: "0 0 auto" }} onClick={reset}>Reset</button>}
        </div>
        <button type="button" className="ghost" onClick={use} disabled={!elapsed}>Use {Math.max(0.25, hours)}h in check-in</button>
        <div className="small muted">{block > 0 ? `☕ ${block} block${block > 1 ? "s" : ""} done. 10 min break after each 50.` : "50 min focus, 10 min break. Close the rings."}</div>
      </div>
    </div>
  );
}
