"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPostFast, setPostStatusFast } from "@/app/(hub)/fast-actions";

type Post = { path: string; title: string; platform: string; status: "idea" | "draft" | "ready" | "posted"; date: string; link: string; text: string };
const COLS: [Post["status"], string, string][] = [["idea", "💡", "Ideas"], ["draft", "✍️", "Drafting"], ["ready", "🚀", "Ready to post"], ["posted", "✅", "Posted"]];
const NEXT: Record<string, Post["status"]> = { idea: "draft", draft: "ready", ready: "posted" };
const LIMIT: Record<string, number> = { X: 280, LinkedIn: 3000, Both: 280 };
const TEMPLATES: [string, string, string][] = [
  ["🧠 TIL", "X", "TIL: <one thing you learned today>\n\nWhy it matters: <one line>\n\n#100DaysOfCode #AIEngineering"],
  ["🛠️ Build log", "LinkedIn", "Day N of my AI engineering journey 🛠️\n\nWhat I built: <feature>\nWhat broke: <bug>\nHow I fixed it: <fix>\nWhat I learned: <lesson>\n\nCode: <github link>\n\n#AIEngineering #Python #BuildInPublic"],
  ["📚 Lesson", "LinkedIn", "Most people think <common belief>.\n\nAfter building <thing> this week, I learned <insight>.\n\n3 takeaways:\n1. \n2. \n3. \n\nWhat would you add?"],
  ["🏆 Win", "Both", "Shipped: <what>\nProof: <tests / numbers / link>\nNext: <what's next>"],
];

/** Content pipeline: compose (with templates + char counter), then move posts Idea → Draft → Ready → Posted. You post them yourself. */
export default function PostsBoard({ posts }: { posts: Post[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("LinkedIn");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [moved, setMoved] = useState<Record<string, Post["status"]>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [link, setLink] = useState("");

  const statusOf = (p: Post) => moved[p.path] ?? p.status;
  const save = (status: string) => start(async () => {
    setError(null);
    const r = await createPostFast(title, platform, text, status);
    if (!r.ok) return setError(r.error);
    setTitle(""); setText(""); router.refresh();
  });
  const move = (p: Post, to: Post["status"], url?: string) => {
    setMoved((m) => ({ ...m, [p.path]: to }));
    start(async () => {
      const r = await setPostStatusFast(p.path, to, url);
      if (!r.ok) { setError(r.error); setMoved((m) => { const n = { ...m }; delete n[p.path]; return n; }); } else router.refresh();
    });
  };
  const copy = async (p: Post) => { await navigator.clipboard.writeText(p.text); setCopied(p.path); setTimeout(() => setCopied(null), 1500); };
  const limit = LIMIT[platform];

  return (
    <div className="posts">
      {error && <p className="error">⚠️ Could not save: {error}</p>}
      <section className="card glow composer">
        <div className="card-head"><h2>✍️ Compose</h2>
          <div className="seg">{["LinkedIn", "X", "Both"].map((p) => <button key={p} type="button" className={platform === p ? "on" : ""} onClick={() => setPlatform(p)}>{p === "LinkedIn" ? "in" : p === "X" ? "𝕏" : "in + 𝕏"} {p !== "Both" && p}</button>)}</div>
        </div>
        <div className="chips" style={{ marginBottom: ".6rem" }}>
          {TEMPLATES.map(([n, pf, t]) => <button type="button" key={n} className="chip" onClick={() => { setText(t); setPlatform(pf); }}>{n}</button>)}
        </div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (only for you)" />
        <div className="composer-box">
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write it in your own voice. Only post what you actually built or learned." />
          <span className={`counter ${text.length > limit ? "over" : text.length > limit * 0.9 ? "near" : ""}`}>
            <svg viewBox="0 0 36 36" width="26" height="26"><circle cx="18" cy="18" r="15" fill="none" strokeWidth="3" style={{ stroke: "rgba(var(--ov), .12)" }} /><circle cx="18" cy="18" r="15" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={94.2} strokeDashoffset={94.2 * (1 - Math.min(1, text.length / limit))} transform="rotate(-90 18 18)" /></svg>
            {limit - text.length}
          </span>
        </div>
        <div className="row">
          <button type="button" className="ghost" disabled={pending || !(title || text)} onClick={() => save("idea")}>💡 Save as idea</button>
          <button type="button" disabled={pending || !text.trim()} onClick={() => save("draft")}>✍️ Save draft</button>
        </div>
      </section>

      <div className="kanban">
        {COLS.map(([st, e, label]) => {
          const list = posts.filter((p) => statusOf(p) === st);
          return (
            <section key={st} className={`kcol k-${st}`}>
              <h3>{e} {label} <small>{list.length}</small></h3>
              {list.map((p, i) => (
                <article key={p.path} className={`kcard ${open === p.path ? "open" : ""}`} style={{ ["--i" as string]: i }}>
                  <div className="kc-top" onClick={() => setOpen(open === p.path ? null : p.path)}>
                    <span className={`pf pf-${p.platform.toLowerCase()}`}>{p.platform === "X" ? "𝕏" : p.platform === "Both" ? "in+𝕏" : "in"}</span>
                    <b>{p.title}</b>
                    <span className="muted small mono">{p.date.slice(5)}</span>
                  </div>
                  {open === p.path && <pre className="kc-text">{p.text.slice(0, 1200)}</pre>}
                  <div className="kc-actions">
                    <button type="button" className="ghost small" onClick={() => copy(p)}>{copied === p.path ? "Copied ✓" : "Copy"}</button>
                    {st === "ready" && (p.platform === "X" || p.platform === "Both") && <a className="button small ghost" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(p.text.slice(0, 280))}`}>Open 𝕏</a>}
                    {st === "ready" && p.platform !== "X" && <a className="button small ghost" target="_blank" rel="noreferrer" href="https://www.linkedin.com/feed/?shareActive=true">Open in</a>}
                    {st === "posted" && p.link && <a className="small" href={p.link} target="_blank" rel="noreferrer">View post ↗</a>}
                    {NEXT[st] && (st === "ready" ? (
                      open === `${p.path}#posted` ? (
                        <span className="row" style={{ flex: "1 1 100%" }}>
                          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Post link (optional)" />
                          <button type="button" className="small" onClick={() => { move(p, "posted", link); setLink(""); setOpen(null); }}>✅ Done</button>
                        </span>
                      ) : <button type="button" className="small" onClick={() => setOpen(`${p.path}#posted`)}>I posted it →</button>
                    ) : <button type="button" className="small" onClick={() => move(p, NEXT[st])}>{st === "idea" ? "Start draft →" : "Ready →"}</button>)}
                  </div>
                </article>
              ))}
              {!list.length && <p className="kc-empty">{st === "posted" ? "Your posted wins land here." : "Nothing here yet."}</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
