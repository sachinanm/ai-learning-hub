/** Turns a plan line into something visual for the calendar: main emoji, short title, hue, side badges and parts. */
export type DayTheme = { emoji: string; title: string; hue: number; kind: string; badges: string[]; parts: { icon: string; text: string }[] };

const PART_ICONS: [RegExp, string][] = [
  [/^(ay\b|angela|warm)/i, "🔥"], [/^python/i, "🐍"], [/jarvis/i, "🤖"], [/^dsa/i, "🧩"], [/^(💬|discuss|topic)/i, "💬"],
  [/(capstone|boss|demo day)/i, "🐉"], [/big project|project/i, "🏗️"], [/quest/i, "⚔️"], [/(review|retro)/i, "🔁"],
  [/(rest|break)/i, "🌙"], [/(post|linkedin|share)/i, "📣"], [/(pytest|test)/i, "🧪"], [/(read|watch)/i, "📺"], [/(cert|exam)/i, "🎓"], [/(interview|mock)/i, "🎤"],
];

const clean = (s: string) => s.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1").replace(/[*`]/g, "").replace(/(^|\s)_|_(\s|$)/g, "$1$2").replace(/\s+/g, " ").trim();

export function dayTheme(raw: string): DayTheme {
  const m = raw.match(/^\*\*([^*]+?):?\*\*:?\s*(.*)$/);
  const body = m ? m[2] : raw;
  const partsRaw = body.split(/\s+·\s+/).map((p) => p.trim()).filter(Boolean);
  const parts = partsRaw.map((p) => ({ icon: PART_ICONS.find(([re]) => re.test(clean(p).replace(/^[^\w]+/u, "")))?.[1] ?? "✦", text: clean(p) }));
  const all = clean(body);
  const named = body.match(/(Capstone|Quest\s*\d+|Big Project\s*\d+|Boss)[^*]*\*([^*]+)\*/i);
  let emoji = "📘", hue = 250, kind = "Learn";
  if (/^❌/u.test(all)) { emoji = "❌"; hue = 0; kind = "Missed"; }
  else if (/demo day|capstone|boss/i.test(all)) { emoji = "🐉"; hue = 15; kind = "Boss"; }
  else if (/big project/i.test(all)) { emoji = "🏗️"; hue = 200; kind = "Project"; }
  else if (/python|quest/i.test(all)) { emoji = "🐍"; hue = 140; kind = "Python"; }
  else if (/\brag\b|retriev|embedding/i.test(all)) { emoji = "📚"; hue = 300; kind = "RAG"; }
  else if (/agent/i.test(all)) { emoji = "🤖"; hue = 265; kind = "Agents"; }
  else if (/review|retro/i.test(all)) { emoji = "🔁"; hue = 45; kind = "Review"; }
  else if (/rest|break|holiday/i.test(all)) { emoji = "🌙"; hue = 230; kind = "Rest"; }
  else if (/dsa/i.test(all)) { emoji = "🧩"; hue = 175; kind = "DSA"; }
  const title = named ? clean(`${named[1].replace(/\s+/g, " ")}: ${named[2]}`) : clean(partsRaw.find((p) => !/^(ay\b|angela|warm)/i.test(clean(p))) ?? all).replace(/^(Python revision|Python):\s*/i, "").slice(0, 60);
  const badges = [...new Set(parts.map((p) => p.icon).filter((i) => i !== emoji && ["🤖", "🧩", "📣", "💬", "🎓", "🎤", "🔁"].includes(i)))].slice(0, 3);
  if (kind === "Missed") return { emoji, title: "Missed · plan shifted", hue, kind, badges: [], parts: [{ icon: "❌", text: all.replace(/^❌\s*/u, "") }] };
  return { emoji, title, hue, kind, badges, parts };
}
