/** Small progress ring. */
export default function Ring({ value, size = 64, stroke = 6, label, hue }: { value: number; size?: number; stroke?: number; label?: React.ReactNode; hue?: number }) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  const color = hue === undefined ? "url(#ringGrad)" : `hsl(${hue} 70% var(--tm))`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring">
      <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: "var(--accent)" }} /><stop offset="1" style={{ stopColor: "var(--accent-2)" }} /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "rgba(var(--ov), .1)" }} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ring-arc" style={{ ["--C" as string]: C }} />
      {label !== undefined && <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="ring-label">{label}</text>}
    </svg>
  );
}
