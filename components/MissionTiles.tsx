import DayCheck from "./DayCheck";
import MissionGrid from "./MissionGrid";
import { renderMarkdown } from "@/lib/markdown";
import { readFile } from "@/lib/store";
import type { Objective } from "@/lib/vault";

const ICONS: [RegExp, string, string][] = [
  [/^(ay\b|angela|warm)/i, "🔥", "Warm-up · 100 Days"], [/^python/i, "🐍", "Python"], [/^(🤖\s*)?jarvis/i, "🤖", "Jarvis Lab"], [/^dsa/i, "🧩", "DSA"], [/^(💬|discuss|topic)/i, "💬", "Discuss"],
  [/^(quest|project|build)/i, "⚔️", "Build"], [/^(review|retro)/i, "🔁", "Review"], [/^(boss|capstone|demo)/i, "🐉", "Boss"],
  [/^(rest|break)/i, "🌙", "Rest"], [/^(post|share|linkedin)/i, "📣", "Share"], [/^(read|watch)/i, "📺", "Watch"],
];

const HUE: Record<string, number> = { "Warm-up · 100 Days": 20, Python: 140, "Jarvis Lab": 265, DSA: 175, Discuss: 200, Build: 30, Review: 45, Boss: 0, Rest: 230, Share: 330, Watch: 290 };

/** Splits a day line ("**Sat Dec 12 (Day 1):** Python: … · DSA: … · 💬 …") into visual tiles. One checkbox for the day. */
export default async function MissionTiles({ o, back, label, when }: { o: Objective; back: string; label?: string; when?: string }) {
  const m = o.text.match(/^\*\*([^*]+?):?\*\*:?\s*(.*)$/);
  const head = m ? m[1] : "";
  const day = head.match(/Day\s*(\d+)/i)?.[1];
  // Key by the day heading (not the line number, which moves when the plan is edited).
  const key = head || String(o.line);
  let initial: number[] = [];
  try { const raw = await readFile("00-Dashboard/Mission-Steps.json"); const all = raw ? JSON.parse(raw) : {}; if (Array.isArray(all[key])) initial = all[key]; } catch {}
  const parts = (m ? m[2] : o.text).split(/\s+·\s+/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={`mission-tiles ${o.done ? "done" : ""}`}>
      <div className="mt-head">
        <DayCheck line={o.line} text={o.text} done={o.done} />
        <div>
          {label && <div className="muted small mono">{label}</div>}
          <div className="mt-day">{day ? <>Day <span className="grad-text">{day}</span></> : head}</div>
          {day && <div className="muted small">{when ?? head.replace(/\s*\(Day\s*\d+\)/i, "")}{when && !head.startsWith(when) ? <span className="faint"> · planned {head.replace(/\s*\(Day\s*\d+\)/i, "").replace(/^\w{3} /, "")}</span> : null}</div>}
        </div>
      </div>
      <MissionGrid id={key} initial={initial}>
        {parts.map((p, i) => {
          const hit = ICONS.find(([re]) => re.test(p.replace(/^[^\w💬]+/u, "")) || re.test(p));
          const body = hit ? p.replace(/^AY warm-up\s*/i, "Angela Yu ").replace(/^(💬\s*)?[A-Za-z ]+:\s*/u, "").replace(/^💬\s*/u, "") : p;
          return (
            <div key={i} className="mt-tile" style={{ ["--i" as string]: i, ["--h" as string]: HUE[hit?.[2] ?? ""] ?? 250 }}>
              <span className="mt-ico">{hit?.[1] ?? "✦"}</span>
              <div>
                <div className="mt-kind">{hit?.[2] ?? "Task"}</div>
                <div className="mt-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(body).replace(/^<p>|<\/p>\s*$/g, "") }} />
              </div>
            </div>
          );
        })}
      </MissionGrid>
    </div>
  );
}
