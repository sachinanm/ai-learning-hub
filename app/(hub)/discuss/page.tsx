import Link from "next/link";
import Flash from "@/components/Flash";
import { paths } from "@/lib/config";
import { readDocs } from "@/lib/vault";
import { newThreadAction } from "../actions";

type T = { title?: string; created?: string; status?: string; topic?: string };

export default async function Discuss({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const threads = await readDocs<T>(paths.discussions, 100);
  return (
    <>
      <div className="page-head"><div><h1>Discuss</h1><p className="muted">One thread per question or topic: doubts, design debates, interview prep. Saved in <code>{paths.discussions}/</code>.</p></div></div>
      <Flash msg={saved} />
      <div className="grid two">
        <section className="card">
          <h2>Start a thread</h2>
          <form action={newThreadAction} className="stack">
            <label>Title<input name="title" required placeholder="Why does asyncio not speed up CPU-bound work?" /></label>
            <label>Topic<input name="topic" placeholder="Python / RAG / System design…" /></label>
            <label>Details (Markdown)<textarea name="body" style={{ minHeight: 160 }} /></label>
            <button>Create thread</button>
          </form>
          <p className="muted small" style={{ marginTop: ".75rem" }}>Coming next: ask your AI mentor right inside a thread.</p>
        </section>
        <section className="card">
          <h2>Threads</h2>
          <ul className="list">
            {threads.map((t) => {
              const replies = (t.body.match(/^### /gm) ?? []).length;
              const slug = t.name;
              return (
                <li key={t.path}>
                  <Link href={`/discuss/${slug}`}>{t.data.title ?? slug}</Link>{" "}
                  <span className={`badge ${t.data.status === "closed" ? "good" : ""}`}>{t.data.status ?? "open"}</span>
                  <div className="muted small">{t.data.created} {t.data.topic && `· ${t.data.topic}`} · {replies} replies</div>
                </li>
              );
            })}
            {!threads.length && <li className="muted">No threads yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
