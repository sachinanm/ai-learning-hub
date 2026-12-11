import { toggleObjectiveAction } from "@/app/(hub)/actions";
import { renderMarkdown } from "@/lib/markdown";
import type { Objective } from "@/lib/vault";

const ICONS: [RegExp, string, string][] = [
  [/^(ay\b|angela|warm)/i, "🔥", "Warm-up · 100 Days"], [/^python/i, "🐍", "Python"], [/^dsa/i, "🧩", "DSA"], [/^(💬|discuss|topic)/i, "💬", "Discuss"],
  [/^(quest|project|build)/i, "⚔️", "Build"], [/^(review|retro)/i, "🔁", "Review"], [/^(boss|capstone|demo)/i, "🐉", "Boss"],
  [/^(rest|break)/i, "🌙", "Rest"], [/^(post|share|linkedin)/i, "📣", "Share"], [/^(read|watch)/i, "📺", "Watch"],
];

/** Splits a day line ("**Sat Dec 12 (Day 1):** Python: … · DSA: … · 💬 …") into visual tiles. One checkbox for the day. */
export default function MissionTiles({ o, back, label }: { o: Objective; back: string; label?: string }) {
  const m = o.text.match(/^\*\*([^*]+?):?\*\*:?\s*(.*)$/);
  const head = m ? m[1] : "";
  const day = head.match(/Day\s*(\d+)/i)?.[1];
  const parts = (m ? m[2] : o.text).split(/\s+·\s+/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={`mission-tiles ${o.done ? "done" : ""}`}>
      <div className="mt-head">
        <form action={toggleObjectiveAction}>
          <input type="hidden" name="line" value={o.line} />
          <input type="hidden" name="text" value={o.text} />
          <input type="hidden" name="back" value={back} />
          <button className="mt-check" aria-label={o.done ? "Mark day not done" : "Mark day done"}>{o.done ? "✓" : ""}</button>
        </form>
        <div>
          {label && <div className="muted small mono">{label}</div>}
          <div className="mt-day">{day ? <>Day <span className="grad-text">{day}</span></> : head}</div>
          {day && <div className="muted small">{head.replace(/\s*\(Day\s*\d+\)/i, "")}</div>}
        </div>
      </div>
      <div className="mt-grid">
        {parts.map((p, i) => {
          const hit = ICONS.find(([re]) => re.test(p.replace(/^[^\w💬]+/u, "")) || re.test(p));
          const body = hit ? p.replace(/^AY warm-up\s*/i, "Angela Yu ").replace(/^(💬\s*)?[A-Za-z ]+:\s*/u, "").replace(/^💬\s*/u, "") : p;
          return (
            <div key={i} className="mt-tile" style={{ ["--i" as string]: i }}>
              <span className="mt-ico">{hit?.[1] ?? "✦"}</span>
              <div>
                <div className="mt-kind">{hit?.[2] ?? "Task"}</div>
                <div className="mt-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(body).replace(/^<p>|<\/p>\s*$/g, "") }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
