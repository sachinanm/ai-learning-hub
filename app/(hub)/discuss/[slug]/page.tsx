import matter from "gray-matter";
import Link from "next/link";
import { notFound } from "next/navigation";
import { config, paths } from "@/lib/config";
import { renderMarkdown } from "@/lib/markdown";
import { readFile } from "@/lib/store";
import { replyAction, setThreadStatusAction } from "../../actions";

export default async function Thread({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]+$/.test(slug)) notFound();
  const raw = await readFile(`${paths.discussions}/${slug}.md`);
  if (!raw) notFound();
  const { data, content } = matter(raw);
  const status = data.status === "closed" ? "closed" : "open";
  return (
    <>
      <p className="small"><Link href="/discuss">← All threads</Link></p>
      <div className="page-head">
        <div><h1>{data.title ?? slug}</h1><p className="muted">{String(data.topic ?? "")} <span className="badge">{status}</span></p></div>
        <form action={setThreadStatusAction}>
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="status" value={status === "open" ? "closed" : "open"} />
          <button className="ghost small">{status === "open" ? "Mark resolved" : "Reopen"}</button>
        </form>
      </div>
      <article className="card prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(content.replace(/^#\s.*\n/, "")) }} />
      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Reply</h2>
        <form action={replyAction} className="stack">
          <input type="hidden" name="slug" value={slug} />
          <div className="row">
            <label>As<select name="author" defaultValue={config.ownerName}><option>{config.ownerName}</option><option>Mentor</option></select></label>
          </div>
          <label>Message (Markdown)<textarea name="body" required style={{ minHeight: 140 }} /></label>
          <button>Post reply</button>
        </form>
      </section>
    </>
  );
}
