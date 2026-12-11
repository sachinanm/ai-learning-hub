"use client";
import { useEffect, useRef, useState } from "react";
import Magnify from "./Magnify";

export type Cell = { icon: string; name: string; cat: string; hue: number; done: number; total: number };

/** Apple-Watch style honeycomb of circular tech bubbles; rows alternate n / n-1 with a half offset. */
export default function Honeycomb({ cells, size = 92 }: { cells: Cell[]; size?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(8);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setN(Math.max(3, Math.floor((el.clientWidth + 10) / (size + 10))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);
  const rows: Cell[][] = [];
  for (let i = 0, r = 0; i < cells.length; r++) { const k = r % 2 ? n - 1 : n; rows.push(cells.slice(i, i + k)); i += k; }
  return (
    <div ref={ref} className="hc" style={{ ["--d" as string]: `${size}px` }}>
      <Magnify selector=".hc-cell" radius={size * 2.1} max={0.42}>
        {rows.map((row, r) => (
          <div key={r} className="hc-row">
            {row.map((c, i) => {
              const state = c.total === 0 ? "off" : c.done ? "lit" : "dim";
              return (
                <div key={c.name} className={`hc-cell ${state}`} style={{ ["--h" as string]: c.hue, ["--p" as string]: c.total ? c.done / c.total : 0, ["--i" as string]: r * n + i }}
                  title={c.total ? `${c.name} · ${c.cat} · ${c.done}/${c.total} skills` : `${c.name} · not in your plan yet`}>
                  <span className="hc-ico">{c.icon}</span>
                  <span className="hc-name">{c.name}</span>
                </div>
              );
            })}
          </div>
        ))}
      </Magnify>
    </div>
  );
}
