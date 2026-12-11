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
      {(() => {
        const body = content.replace(/^#\s.*\n/, "");
        const [intro, ...rest] = body.split(/^###\s+/m);
        return (
          <>
            {intro.trim() && <article className="card prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(intro) }} />}
            <div className="chat">
              {rest.map((chunk, i) => {
                const [head, ...lines] = chunk.split("\n");
                const author = head.split("·").pop()?.trim() ?? "";
                const mentor = /mentor|claude/i.test(author);
                return (
                  <div key={i} className={`msg ${mentor ? "them" : "me"}`} style={{ ["--i" as string]: i }}>
                    <span className="msg-av">{mentor ? "🧑‍🏫" : "🙋"}</span>
                    <div className="msg-bubble">
                      <div className="msg-head"><b>{author}</b> <span className="muted small mono">{head.split("·")[0].trim()}</span></div>
                      <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(lines.join("\n")) }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        );
      })()}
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
