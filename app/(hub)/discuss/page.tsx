import Link from "next/link";
import Flash from "@/components/Flash";
import { paths } from "@/lib/config";
import { addDays, todayISO } from "@/lib/dates";
import { renderMarkdown } from "@/lib/markdown";
import { getDailyTopics, readDocs } from "@/lib/vault";
import { dailyTopicAction, newThreadAction } from "../actions";

type T = { title?: string; created?: string; status?: string; topic?: string };
const TOPIC_EMOJI: [RegExp, string][] = [[/llm|token|model|gpt|claude/i, "🧠"], [/rag|retriev|embed|vector/i, "📚"], [/agent|tool|mcp/i, "🤖"], [/eval|test|judge/i, "📏"], [/python|async|fastapi/i, "🐍"], [/design|scale|system|latency|cache/i, "🏗️"], [/security|inject|guard/i, "🛡️"], [/cost|price|token/i, "💰"], [/fine|lora|train/i, "🪶"]];
const emojiOf = (s: string) => TOPIC_EMOJI.find(([re]) => re.test(s))?.[1] ?? "💬";
const STARTERS: [string, string][] = [["🤔", "I don't get why "], ["⚖️", "Design debate: X vs Y for "], ["🎤", "Interview Q: how would you "], ["🐛", "Stuck on a bug: "], ["💡", "Idea: what if Jarvis could "]];

export default async function Discuss({ searchParams }: { searchParams: Promise<{ saved?: string; q?: string }> }) {
  const { saved, q } = await searchParams;
  const today = todayISO();
  const [threads, topics] = await Promise.all([readDocs<T>(paths.discussions, 120), getDailyTopics()]);
  const topic = topics.find((t) => t.date === today) ?? topics.find((t) => t.date > today) ?? topics[topics.length - 1];
  const upcoming = topics.filter((t) => t.date > (topic?.date ?? today)).slice(0, 8);
  const logged = new Set(threads.filter((t) => t.name.endsWith("-daily-topic")).map((t) => t.name.slice(0, 10)));
  const chain = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  let streak = 0; for (let i = chain.length - 1; i >= 0 && logged.has(chain[i]); i--) streak++;
  const open = threads.filter((t) => !t.name.endsWith("-daily-topic"));
  const pills = topic ? topic.body.split(/\r?\n/).map((l) => l.match(/^\s*[-*]\s+\*\*([^*]+?):?\*\*:?\s*(.*)$/)).filter(Boolean) : [];

  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">DAILY 15-MIN AI DISCUSSION</div>
          <h1>Think out loud, <span className="grad-text">every day</span></h1>
          <div className="talk-chain" title="Last 14 days: daily topic logged">
            {chain.map((d) => <i key={d} className={`${logged.has(d) ? "on" : ""} ${d === today ? "today" : ""}`} title={d} />)}
            <span className="chip accent">🔥 {streak}-day talk streak</span>
          </div>
        </div>
      </header>
      <Flash msg={saved} />

      {topic && (
        <section className="card glow talk-hero" data-tilt>
          <div className="th-emoji">{emojiOf(topic.title)}</div>
          <div className="th-main">
            <div className="muted small mono">{topic.date === today ? "TODAY'S TOPIC" : `NEXT TOPIC · ${topic.date.slice(5)}`}</div>
            <h2>{topic.title}</h2>
            <div className="topic-pills">
              {pills.map((mm, i) => (
                <div key={i} className="topic-pill" style={{ ["--i" as string]: i }}>
                  <b>{/watch|read/i.test(mm![1]) ? "📺 " : /discuss/i.test(mm![1]) ? "🗣️ " : /log/i.test(mm![1]) ? "📝 " : "✦ "}{mm![1]}</b>
                  <span dangerouslySetInnerHTML={{ __html: renderMarkdown(mm![2]).replace(/^<p>|<\/p>\s*$/g, "") }} />
                </div>
              ))}
            </div>
            <form action={dailyTopicAction} className="talk-form">
              <input type="hidden" name="date" value={topic.date} />
              <input type="hidden" name="title" value={topic.title} />
              <input type="hidden" name="body" value={topic.body} />
              <textarea name="take" placeholder="Your take in your own words: what is it, why it matters, where you'd use it…" />
              <div className="row">
                <input name="news" placeholder="📰 One AI news item you saw today (+ link)" />
                <button style={{ flex: "0 0 auto" }}>💬 Post my take</button>
              </div>
            </form>
            {logged.has(topic.date) && <p className="small"><Link href={`/discuss/${topic.date}-daily-topic`}>Open today&apos;s thread →</Link></p>}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <>
          <h2 className="sec-title" style={{ marginTop: "1.4rem" }}>🗓️ Coming up <span className="muted small">hover to peek at the question</span></h2>
          <div className="topic-strip">
            {upcoming.map((t, i) => {
              const ask = t.body.match(/\*\*Discuss:?\*\*:?\s*(.*)/i)?.[1] ?? "";
              return (
                <div key={t.date} className="flip" style={{ ["--i" as string]: i }} tabIndex={0}>
                  <div className="flip-in">
                    <div className="flip-front"><span className="ff-emoji">{emojiOf(t.title)}</span><span className="mono small muted">{t.date.slice(5)}</span><b>{t.title}</b></div>
                    <div className="flip-back"><span className="mono small">🗣️ Discuss</span><span>{ask.replace(/[*`]/g, "").slice(0, 140) || "Open question for the day."}</span></div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="grid two" style={{ marginTop: "1.4rem" }}>
        <section className="card">
          <div className="card-head"><h2>✨ Start a thread</h2></div>
          <div className="chips" style={{ marginBottom: ".6rem" }}>
            {STARTERS.map(([e, s]) => <Link key={s} href={`/discuss?q=${encodeURIComponent(s)}`} scroll={false} className="chip">{e} {s.replace(/[: ]+$/, "").replace(/ (why|for|how would you|could)$/i, "…")}</Link>)}
          </div>
          <form action={newThreadAction} className="stack" key={q ?? ""}>
            <label>Question<input name="title" required defaultValue={q ?? ""} autoFocus={!!q} placeholder="Why does asyncio not speed up CPU-bound work?" /></label>
            <label>Topic<input name="topic" placeholder="Python / RAG / System design…" /></label>
            <label>Details (Markdown)<textarea name="body" style={{ minHeight: 110 }} /></label>
            <button>Create thread</button>
          </form>
        </section>
        <section className="card">
          <div className="card-head"><h2>💬 Threads</h2><span className="muted small mono">{open.length}</span></div>
          <div className="bubbles">
            {open.map((t, i) => {
              const replies = (t.body.match(/^### /gm) ?? []).length;
              const title = t.data.title ?? t.name;
              return (
                <Link key={t.path} href={`/discuss/${t.name}`} className={`bubble ${i % 2 ? "alt" : ""} ${t.data.status === "closed" ? "closed" : ""}`} style={{ ["--i" as string]: i }}>
                  <span className="b-emoji">{emojiOf(`${title} ${t.data.topic ?? ""}`)}</span>
                  <span className="b-main"><b>{title}</b><span className="muted small">{t.data.created}{t.data.topic ? ` · ${t.data.topic}` : ""}</span></span>
                  <span className="b-count">{t.data.status === "closed" ? "✓" : replies}</span>
                </Link>
              );
            })}
            {!open.length && <p className="muted small">No threads yet. Tap a starter on the left.</p>}
          </div>
          {logged.size > 0 && <p className="small muted" style={{ marginTop: ".6rem" }}>{logged.size} daily topic{logged.size > 1 ? "s" : ""} logged · <Link href={`/vault?p=${encodeURIComponent(paths.discussions)}`}>browse</Link></p>}
        </section>
      </div>
    </>
  );
}
