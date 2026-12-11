import { hueOf } from "@/lib/gamemap";

/** Spider chart of mastery per area (server-rendered SVG, animated in CSS). */
export default function Radar({ data }: { data: { area: string; done: number; total: number }[] }) {
  const n = data.length;
  if (n < 3) return null;
  const S = 320, c = S / 2, R = 115;
  const pt = (i: number, r: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  };
  const ring = (f: number) => data.map((_, i) => pt(i, R * f).join(",")).join(" ");
  const shape = data.map((d, i) => pt(i, R * Math.max(0.04, d.total ? d.done / d.total : 0)).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="radar" role="img" aria-label="Mastery by area">
      {[0.25, 0.5, 0.75, 1].map((f) => <polygon key={f} points={ring(f)} className="radar-ring" />)}
      {data.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={c} y1={c} x2={x} y2={y} className="radar-ring" />; })}
      <polygon points={shape} className="radar-shape" />
      {data.map((d, i) => {
        const [x, y] = pt(i, R + 22);
        const pct = d.total ? Math.round((d.done / d.total) * 100) : 0;
        return (
          <g key={d.area}>
            <circle cx={pt(i, R * Math.max(0.04, d.total ? d.done / d.total : 0))[0]} cy={pt(i, R * Math.max(0.04, d.total ? d.done / d.total : 0))[1]} r="3.5" style={{ fill: `hsl(${hueOf(d.area)} 70% var(--tm))` }} />
            <text x={x} y={y} textAnchor={x < c - 5 ? "end" : x > c + 5 ? "start" : "middle"} dominantBaseline="middle" className="radar-label">
              <tspan style={{ fill: `hsl(${hueOf(d.area)} 75% var(--tl))` }}>●</tspan> {d.area.replace("AI System Design", "Sys Design").replace("AI Security", "Security")} <tspan className="radar-pct">{pct}%</tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}
