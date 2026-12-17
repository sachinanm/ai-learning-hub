import { toggleObjectiveAction } from "@/app/(hub)/actions";
import type { Objective as O } from "@/lib/vault";
import { renderMarkdown } from "@/lib/markdown";

export default function Objective({ o, back }: { o: O; back: string }) {
  const html = renderMarkdown(o.text).replace(/^<p>|<\/p>\s*$/g, "");
  return (
    <li className={`objective ${o.done ? "done" : ""} ${o.missed ? "missed" : ""}`}>
      <form action={toggleObjectiveAction}>
        <input type="hidden" name="line" value={o.line} />
        <input type="hidden" name="text" value={o.text} />
        <input type="hidden" name="back" value={back} />
        {o.missed ? <span className="box x" aria-label="Missed">✕</span> : <button className="box" aria-label={o.done ? "Mark not done" : "Mark done"}>{o.done ? "✓" : ""}</button>}
      </form>
      <span className="text" dangerouslySetInnerHTML={{ __html: html }} />
    </li>
  );
}
