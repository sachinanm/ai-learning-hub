import { addDays, parseISO } from "@/lib/dates";

/** GitHub-style heatmap of study hours for the last `weeks` weeks (Sunday-first columns). */
export default function Heatmap({ byDay, today, weeks = 17, target = 3 }: { byDay: Map<string, number>; today: string; weeks?: number; target?: number }) {
  const start = addDays(today, -parseISO(today).getUTCDay() - (weeks - 1) * 7);
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i);
    const h = byDay.get(d) ?? 0;
    const lvl = d > today ? -1 : h <= 0 ? 0 : h < target * 0.34 ? 1 : h < target * 0.67 ? 2 : h < target ? 3 : 4;
    cells.push(<span key={d} title={`${d}: ${h}h`} className={`${lvl > 0 ? `h${lvl}` : ""} ${d === today ? "today" : ""}`} style={lvl < 0 ? { opacity: 0.25 } : undefined} />);
  }
  return <div className="heatmap" aria-label="Study hours heatmap">{cells}</div>;
}
