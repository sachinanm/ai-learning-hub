"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addFindFast, setFindStatusFast } from "@/app/(hub)/fast-actions";
import { celebrate } from "@/lib/celebrate";

type Find = { path: string; title: string; url: string; source: string; area: string; status: "inbox" | "this-week" | "later" | "done" | "dropped"; created: string; note: string };
const SRC: Record<string, [string, string]> = { instagram: ["📸", "Reel"], youtube: ["▶️", "Video"], linkedin: ["in", "LinkedIn"], x: ["𝕏", "Post"], pdf: ["📄", "PDF"], github: ["🐙", "Repo"], web: ["🔗", "Link"], note: ["📝", "Note"] };
const COLS: [Find["status"], string, string][] = [["inbox", "📥", "To sort"], ["this-week", "🎯", "Use this week"], ["later", "🗂️", "Later"], ["done", "✅", "Learned"]];
const detect = (u: string) => /instagram/.test(u) ? "instagram" : /youtu/.test(u) ? "youtube" : /linkedin/.test(u) ? "linkedin" : /(x|twitter)\.com/.test(u) ? "x" : /\.pdf/.test(u) ? "pdf" : /github/.test(u) ? "github" : u ? "web" : "note";

export default function FindsBoard({ finds, areas, library, obsidianBase }: { finds: Find[]; areas: string[]; library: { name: string; path: string }[]; obsidianBase: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [url, setUrl] = useState(""); const [title, setTitle] = useState(""); const [note, setNote] = useState(""); const [area, setArea] = useState("");
  const [moved, setMoved] = useState<Record<string, Find["status"]>>({});
  const [error, setError] = useState<string | null>(null);
  const st = (f: Find) => moved[f.path] ?? f.status;
  const week = finds.filter((f) => st(f) === "this-week").length;

  const add = () => start(async () => {
    setError(null);
    const r = await addFindFast(url, title, area, note);
    if (!r.ok) return setError(r.error);
    setUrl(""); setTitle(""); setNote(""); router.refresh();
  });
  const move = (f: Find, to: Find["status"], el?: Element) => {
    if (to === "done" && el) celebrate(el, "Learned! +15 XP 📚");
    setMoved((m) => ({ ...m, [f.path]: to }));
    start(async () => {
      const r = await setFindStatusFast(f.path, to);
      if (!r.ok) { setError(r.error); setMoved((m) => { const n = { ...m }; delete n[f.path]; return n; }); } else router.refresh();
    });
  };
  const s = SRC[detect(url.toLowerCase())];

  return (
    <div className="finds">
      {error && <p className="error">⚠️ Could not save: {error}</p>}
      <section className="card glow find-add">
        <div className="fa-row">
          <span className="fa-src" title={s[1]}>{s[0]}</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a reel / video / post / PDF link…" onKeyDown={(e) => e.key === "Enter" && (url || title) && add()} />
        </div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is it about? (e.g. 5 RAG chunking tricks)" />
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why it caught your eye (optional)" style={{ minHeight: 56 }} />
        <div className="chips">{areas.map((a) => <button type="button" key={a} className={`chip ${area === a ? "accent" : ""}`} onClick={() => setArea(area === a ? "" : a)}>{a}</button>)}</div>
        <button type="button" disabled={pending || !(url || title)} onClick={add}>📥 Save find</button>
      </section>

      {week > 3 && <p className="find-warn">⚠️ {week} finds in “this week”. Pick 3 max, or none of them gets used.</p>}
      <div className="kanban">
        {COLS.map(([c, e, label]) => {
          const list = finds.filter((f) => st(f) === c);
          return (
            <section key={c} className={`kcol k-${c}`}>
              <h3>{e} {label} <small>{list.length}</small></h3>
              {list.map((f, i) => {
                const [ic, kind] = SRC[f.source] ?? SRC.web;
                return (
                  <article key={f.path} className={`kcard find-card src-${f.source}`} style={{ ["--i" as string]: i }}>
                    <div className="kc-top">
                      <span className="find-ic">{ic}</span>
                      <b>{f.url ? <a href={f.url} target="_blank" rel="noreferrer">{f.title}</a> : f.title}</b>
                    </div>
                    <div className="muted small">{kind}{f.area ? ` · ${f.area}` : ""} · {f.created.slice(5)}</div>
                    {f.note && <p className="find-note">{f.note}</p>}
                    <div className="kc-actions">
                      {c !== "this-week" && c !== "done" && <button type="button" className="small" onClick={() => move(f, "this-week")}>🎯 This week</button>}
                      {c === "inbox" && <button type="button" className="ghost small" onClick={() => move(f, "later")}>Later</button>}
                      {c === "this-week" && <button type="button" className="small" onClick={(ev) => move(f, "done", ev.currentTarget)}>✅ Learned it</button>}
                      {c !== "done" && <button type="button" className="ghost small" onClick={() => move(f, "dropped")}>Drop</button>}
                    </div>
                  </article>
                );
              })}
              {!list.length && <p className="kc-empty">{c === "inbox" ? "Paste your next reel here." : "Nothing here."}</p>}
            </section>
          );
        })}
      </div>

      {library.length > 0 && (
        <section className="card" style={{ marginTop: "1rem" }}>
          <div className="card-head"><h2>📚 Library shelf</h2><span className="muted small">PDFs in 16-Resources · opens in Obsidian</span></div>
          <div className="shelf">
            {library.map((b, i) => (
              <a key={b.path} className="book" href={`${obsidianBase}${encodeURIComponent(b.path)}`} style={{ ["--i" as string]: i, ["--h" as string]: (i * 67) % 360 }} title={b.name}>
                <span className="book-spine" /><span className="book-title">{b.name}</span><span className="book-ic">📄</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
