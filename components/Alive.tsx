"use client";
import { useEffect } from "react";

/** Makes the UI feel alive: a cursor spotlight on cards (sets --mx/--my) and gentle 3D tilt on [data-tilt]. One global listener, no re-renders. */
export default function Alive() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(hover: none)").matches) return;
    let raf = 0, last: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = (e.target as HTMLElement | null)?.closest?.(".card, .glass, [data-tilt]") as HTMLElement | null;
        if (last && last !== el) { last.style.removeProperty("--rx"); last.style.removeProperty("--ry"); last.classList.remove("lit-spot"); }
        last = el;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        el.classList.add("lit-spot");
        if (el.hasAttribute("data-tilt")) {
          el.style.setProperty("--ry", `${((x / r.width) - 0.5) * 8}deg`);
          el.style.setProperty("--rx", `${((y / r.height) - 0.5) * -8}deg`);
        }
      });
    };
    const leave = () => { if (last) { last.style.removeProperty("--rx"); last.style.removeProperty("--ry"); last.classList.remove("lit-spot"); last = null; } };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); };
  }, []);
  return (
    <div className="aurora" aria-hidden>
      <i /><i /><i />
    </div>
  );
}
