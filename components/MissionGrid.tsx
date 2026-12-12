"use client";
import { Children, useEffect, useRef, useState } from "react";
import { getMissionStepsFast, setMissionStepFast } from "@/app/(hub)/fast-actions";
import { celebrate } from "@/lib/celebrate";

/** Wraps mission tiles: tap a tile to tick that step. Ticks are saved in the vault, so every device you sign in on sees the same steps. */
export default function MissionGrid({ id, initial, children }: { id: string; initial: number[]; children: React.ReactNode }) {
  const items = Children.toArray(children);
  const [done, setDone] = useState<number[]>(initial);
  const [note, setNote] = useState("");
  const pending = useRef(0);
  // One-time move of ticks saved on this device (older version) into the vault.
  useEffect(() => {
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith("mission.") && (k === `mission.${id}` || k.endsWith(`:${id}`)));
      const local = [...new Set(keys.flatMap((k) => JSON.parse(localStorage.getItem(k) ?? "[]") as number[]))].filter((n) => !initial.includes(n));
      keys.forEach((k) => localStorage.removeItem(k));
      if (local.length) setMissionStepFast(id, -1, true, local).then((r) => r.ok && setDone(r.done)).catch(() => {});
    } catch {}
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Pick up ticks made on another device when you come back to this tab.
  useEffect(() => {
    const pull = () => {
      if (document.visibilityState !== "visible" || pending.current) return;
      getMissionStepsFast(id).then((r) => { if (r.ok && !pending.current) setDone(r.done); }).catch(() => {});
    };
    const t = setInterval(pull, 15_000);
    document.addEventListener("visibilitychange", pull); window.addEventListener("focus", pull);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", pull); window.removeEventListener("focus", pull); };
  }, [id]);
  const toggle = (i: number) => {
    const on = !done.includes(i);
    setDone((d) => (on ? [...d, i] : d.filter((x) => x !== i)));
    pending.current++;
    setMissionStepFast(id, i, on)
      .then((r) => { if (r.ok) { setNote(""); if (pending.current === 1) setDone(r.done); } else setNote("⚠️ not saved, try again"); })
      .catch(() => setNote("⚠️ app was updated, refresh the page"))
      .finally(() => { pending.current--; });
  };
  const pct = items.length ? done.length / items.length : 0;
  return (
    <>
      <div className="mg-progress" aria-label={`${done.length} of ${items.length} steps`}>
        <span className="mg-bar"><i style={{ width: `${pct * 100}%` }} /></span>
        <span className="mg-count">{note || `${done.length}/${items.length} steps${pct === 1 ? " · 🎉 tick the day!" : ""}`}</span>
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
