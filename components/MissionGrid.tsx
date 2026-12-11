"use client";
import { Children, useEffect, useState } from "react";
import { celebrate } from "@/lib/celebrate";

/** Wraps mission tiles: tap a tile to tick that step (kept on this device), with a live step-progress bar. The day checkbox still saves to the vault. */
export default function MissionGrid({ id, children }: { id: string; children: React.ReactNode }) {
  const items = Children.toArray(children);
  const key = `mission.${id}`;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch {} }, [key]);
  const toggle = (i: number) => setDone((d) => { const n = d.includes(i) ? d.filter((x) => x !== i) : [...d, i]; localStorage.setItem(key, JSON.stringify(n)); return n; });
  const pct = items.length ? done.length / items.length : 0;
  return (
    <>
      <div className="mg-progress" aria-label={`${done.length} of ${items.length} steps`}>
        <span className="mg-bar"><i style={{ width: `${pct * 100}%` }} /></span>
        <span className="mg-count">{done.length}/{items.length} steps{pct === 1 ? " · 🎉 tick the day!" : ""}</span>
      </div>
      <div className="mt-grid">
        {items.map((c, i) => (
          <div key={i} role="button" tabIndex={0} className={`mg-step ${done.includes(i) ? "ticked" : ""}`} onClick={(e) => { if (!done.includes(i)) celebrate(e.currentTarget, done.length + 1 === items.length ? "All steps! 🎉" : "+5 XP", done.length + 1 === items.length); toggle(i); }} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(i))}>
            <span className="mg-num">{done.includes(i) ? "✓" : i + 1}</span>
            {c}
          </div>
        ))}
      </div>
    </>
  );
}
