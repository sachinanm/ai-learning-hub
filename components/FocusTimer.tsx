"use client";
import { useEffect, useState } from "react";

const KEY = "hub.focusTimer.v1";
type State = { running: boolean; startedAt: number | null; accumulated: number; date: string; blockMin?: number };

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
  const blockMin = st.blockMin ?? 50;
  const block = Math.floor(elapsed / (blockMin * 60_000));

  const start = () => setSt((s) => ({ ...s, running: true, startedAt: Date.now() }));
  const pause = () => setSt((s) => ({ ...s, running: false, startedAt: null, accumulated: s.accumulated + (s.startedAt ? Date.now() - s.startedAt : 0) }));
  const reset = () => setSt((s) => ({ running: false, startedAt: null, accumulated: 0, date: today, blockMin: s.blockMin }));
  const setMode = (m: number) => setSt((s) => ({ ...s, blockMin: m }));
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

  const blockMs = blockMin * 60_000;
  const inBlock = elapsed % blockMs;
  const blockPct = inBlock / blockMs;
  const left = blockMs - inBlock;
  const lm = Math.floor(left / 60000), ls = String(Math.floor(left / 1000) % 60).padStart(2, "0");
  const STAGES = ["🌰", "🌱", "🌿", "🪴", "🌳"];
  const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(blockPct * STAGES.length))];
  const level = 196 - blockPct * 172; // water line inside a 200px orb (y from 196 → 24)
  const fresh = st.running && block > 0 && inBlock < 60_000; // just finished a block

  return (
    <div className={`timer orb-timer ${st.running ? "running" : ""} ${fresh ? "fresh" : ""}`}>
      <div className="orb-wrap">
        <div className="orb">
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
            <span className="orb-stage">{fresh ? "🍎" : stage}</span>
            <span className="orb-time">{loaded ? (st.running || elapsed ? `${String(lm).padStart(2, "0")}:${ls}` : `${blockMin}:00`) : `${blockMin}:00`}</span>
            <span className="orb-sub">{fresh ? "block done! take 10" : st.running ? "growing…" : elapsed ? "paused" : "plant a focus seed"}</span>
          </div>
        </div>
        <div className="orb-harvest" title="Blocks finished today">
          {Array.from({ length: Math.max(4, block) }, (_, i) => <span key={i} className={i < block ? "got" : ""}>{i < block ? "🌳" : "·"}</span>)}
        </div>
      </div>
      <div className="orb-side">
        <div className="seg" role="group" aria-label="Block length">
          {[25, 50, 90].map((m) => <button key={m} type="button" className={blockMin === m ? "on" : ""} onClick={() => setMode(m)}>{m} min</button>)}
        </div>
        <div className="orb-stats">
          <div><b>{fmt(elapsed).slice(0, 5)}</b><span>focused today</span></div>
          <div><b>{Math.round(pct * 100)}%</b><span>of {targetHours}h goal</span></div>
        </div>
        <div className="orb-goal"><i style={{ width: `${pct * 100}%` }} /></div>
        <div className="row" style={{ alignItems: "center" }}>
          {st.running ? <button type="button" onClick={pause}>⏸ Pause</button> : <button type="button" onClick={start}>🌱 {elapsed ? "Keep growing" : "Start focus"}</button>}
          {elapsed > 0 && <button type="button" className="ghost small" style={{ flex: "0 0 auto" }} onClick={reset}>Reset</button>}
        </div>
        <button type="button" className="ghost" onClick={use} disabled={!elapsed}>Log {Math.max(0.25, hours)}h to today</button>
      </div>
    </div>
  );
}
