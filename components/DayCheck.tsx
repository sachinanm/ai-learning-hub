"use client";
import { useState } from "react";
import { toggleObjectiveFast } from "@/app/(hub)/fast-actions";
import { celebrate } from "@/lib/celebrate";

export default function DayCheck({ line, text, done: initial }: { line: number; text: string; done: boolean }) {
  const [done, setDone] = useState(initial);
  const [error, setError] = useState("");
  const click = async (e: React.MouseEvent) => {
    const want = !done;
    if (want) celebrate(e.currentTarget, "Day complete! +50 XP 🎉", true);
    setDone(want); setError("");
    document.querySelector(".mission-tiles")?.classList.toggle("done", want);
    const r = await toggleObjectiveFast(line, text);
    if (!r.ok) { setDone(!want); document.querySelector(".mission-tiles")?.classList.toggle("done", !want); setError(r.error); }
  };
  return (
    <>
      <button type="button" className="mt-check" onClick={click} aria-pressed={done} aria-label={done ? "Mark day not done" : "Mark day done"}>{done ? "✓" : ""}</button>
      {error && <span className="skill-err" style={{ position: "absolute" }}>⚠️ {error}</span>}
    </>
  );
}
