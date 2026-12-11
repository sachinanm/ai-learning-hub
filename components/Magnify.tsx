"use client";
import { useEffect, useRef } from "react";

/**
 * Dock / Apple Watch style magnification for a grid of items.
 * Desktop: items near the pointer grow. Touch / scroll: items near the screen centre grow.
 * Sets --mag on each direct child; CSS turns it into a scale.
 */
export default function Magnify({ children, className = "", radius = 170, max = 0.32, selector }: { children: React.ReactNode; className?: string; radius?: number; max?: number; selector?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let pointer: { x: number; y: number } | null = null;
    const fine = window.matchMedia("(hover: hover)").matches;
    const apply = () => {
      raf = 0;
      const items = (selector ? el.querySelectorAll(selector) : el.children) as unknown as Iterable<HTMLElement>;
      const cx = pointer?.x ?? window.innerWidth / 2;
      const cy = pointer?.y ?? window.innerHeight / 2;
      const r = pointer ? radius : radius * 1.6;
      for (const it of items) {
        const b = it.getBoundingClientRect();
        const d = Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy);
        const t = Math.max(0, 1 - d / r);
        it.style.setProperty("--mag", (t * t * (3 - 2 * t) * max).toFixed(3));
      }
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(apply); };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { pointer = { x: e.clientX, y: e.clientY }; queue(); } };
    const leave = () => { pointer = null; if (fine) for (const it of (selector ? el.querySelectorAll(selector) : el.children) as unknown as Iterable<HTMLElement>) it.style.setProperty("--mag", "0"); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    if (!fine) { window.addEventListener("scroll", queue, { passive: true }); queue(); }
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); window.removeEventListener("scroll", queue); cancelAnimationFrame(raf); };
  }, [radius, max, selector]);
  return <div ref={ref} className={`magnify ${className}`}>{children}</div>;
}
