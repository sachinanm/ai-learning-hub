import Link from "next/link";
import Flash from "@/components/Flash";
import { paths } from "@/lib/config";
import { readDocs } from "@/lib/vault";
import { captureAction } from "../actions";

const KINDS = [
  ["note", "📝 Note"], ["idea", "💡 Idea"], ["question", "❓ Question"], ["resource", "🔗 Resource"], ["post", "📣 Post draft"],
] as const;

export default async function Capture({ searchParams }: { searchParams: Promise<{ saved?: string; kind?: string }> }) {
  const { saved, kind } = await searchParams;
  const items = await readDocs<{ kind?: string; created?: string; status?: string; tags?: string[] }>(paths.inbox, 60);
  const shown = kind ? items.filter((i) => i.data.kind === kind) : items;
  return (
    <>
      <div className="page-head"><div><h1>Capture</h1><p className="muted">Notes, ideas, questions, resources and post drafts land in <code>{paths.inbox}/</code>. Process them in Obsidian.</p></div></div>
      <Flash msg={saved} />
      <div className="grid two">
        <section className="card">
          <form action={captureAction} className="stack">
            <div className="row">
              <label>Type<select name="kind" defaultValue={kind ?? "note"}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label>Tags<input name="tags" placeholder="rag, fastapi" /></label>
            </div>
            <label>Title<input name="title" placeholder="Optional: first line is used otherwise" /></label>
            <label>Body (Markdown)<textarea name="body" required style={{ minHeight: 200 }} /></label>
            <button>Save to vault</button>
          </form>
        </section>
        <section className="card">
          <div className="row" style={{ marginBottom: ".5rem" }}>
            <div className="small">
              Filter: <Link href="/capture">all</Link>{KINDS.map(([v]) => <span key={v}> · <Link href={`/capture?kind=${v}`}>{v}</Link></span>)}
            </div>
          </div>
          <ul className="list">
            {shown.map((n) => (
              <li key={n.path}>
                <Link href={`/vault?p=${encodeURIComponent(n.path)}`}>{n.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} - /, "")}</Link>{" "}
                <span className="badge">{n.data.kind ?? "note"}</span>
                <div className="muted small">{n.data.created} · {n.body.trim().replace(/^#.*\n?/, "").trim().slice(0, 120)}</div>
              </li>
            ))}
            {!shown.length && <li className="muted">Nothing captured yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
