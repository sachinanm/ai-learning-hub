import Link from "next/link";
import Ring from "@/components/Ring";
import Magnify from "@/components/Magnify";
import SkillChip from "@/components/SkillChip";
import { AREAS, getGameMap, hueOf, type Skill } from "@/lib/gamemap";

/** Tech stack badges. A badge lights up once any roadmap skill matching it is ticked. */
const TECH: [string, string, RegExp][] = [
  ["🐍", "Python", /python|comprehension|generator|decorator|asyncio|pathlib|oop/i],
  ["🧪", "pytest", /pytest|test/i],
  ["📐", "Pydantic", /pydantic|structured output/i],
  ["⚡", "FastAPI", /fastapi|http & rest|api design/i],
  ["🐘", "PostgreSQL", /postgres|sql|transaction|index/i],
  ["🟥", "Redis", /redis|cach/i],
  ["🐳", "Docker", /docker/i],
  ["🔁", "CI/CD", /ci\s*\/\s*cd|evals in ci|github actions/i],
  ["🌿", "Git", /\bgit\b/i],
  ["🔤", "Tokenizers", /token/i],
  ["🧠", "Claude / LLM APIs", /function calling|system prompt|prompt caching|streaming|reasoning model/i],
  ["🧲", "Embeddings", /embedding|cosine/i],
  ["🗄️", "Vector DBs", /vector database|pgvector|hnsw|qdrant/i],
  ["🔎", "Hybrid search", /bm25|hybrid|rerank/i],
  ["🤖", "Agents", /agent loop|react\b|tool calling|planning/i],
  ["🔌", "MCP", /\bmcp\b/i],
  ["🕸️", "LangGraph", /langgraph|state & checkpoint/i],
  ["📏", "Evals", /golden|llm as a judge|faithfulness|eval/i],
  ["🔭", "Tracing", /tracing|observab/i],
  ["🛡️", "Guardrails", /guardrail|injection|jailbreak|pii/i],
  ["🔥", "PyTorch", /pytorch|neural net|backprop|transformer/i],
  ["📊", "scikit-learn", /regression|xgboost|gradient boost|classif|sklearn/i],
  ["🪶", "LoRA", /lora|fine-tun|quantiz/i],
  ["🚀", "vLLM", /vllm|batching|pagedattention/i],
  ["☁️", "AWS", /aws|bedrock|lambda|s3/i],
  ["📈", "DSA", /arrays|two pointers|sliding window|stack|binary search|tree|graph|dynamic programming|heap|neetcode/i],
];

const SOURCE_A = new Set(["Backend", "LLM", "RAG", "Agents", "Evals", "AI System Design", "AI Security", "Deployment"]);
const ICON: Record<string, string> = { Python: "🐍", DSA: "🧩", Backend: "🧱", LLM: "🧠", RAG: "📚", Agents: "🤖", Evals: "📏", "AI System Design": "🏗️", "AI Security": "🛡️", Deployment: "🚀", ML: "🥋", Cloud: "☁️", Career: "💼" };

export default async function Skills({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area: pick } = await searchParams;
  const game = await getGameMap();
  if (!game) return <p className="muted">No Game-Map.md yet.</p>;
  const skills = game.levels.flatMap((l) => l.skills);
  const byArea = new Map<string, Skill[]>();
  for (const s of skills) byArea.set(s.area, [...(byArea.get(s.area) ?? []), s]);
  const areas = [...byArea.keys()].sort((a, b) => ((AREAS.indexOf(a as never) + 99) % 99) - ((AREAS.indexOf(b as never) + 99) % 99));
  const sel = pick && byArea.has(pick) ? pick : undefined;
  const done = skills.filter((s) => s.done).length;
  const tech = TECH.map(([icon, name, re]) => {
    const m = skills.filter((s) => re.test(`${s.name} ${s.note}`));
    const d = m.filter((s) => s.done).length;
    return { icon, name, total: m.length, done: d, lit: d > 0 };
  }).filter((t) => t.total > 0);

  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">SKILL WALL</div>
          <h1>Your <span className="grad-text">tech stack</span> and skills</h1>
          <div className="chips">
            <span className="chip accent">✨ {done}/{skills.length} skills earned</span>
            <span className="chip">🧰 {tech.filter((t) => t.lit).length}/{tech.length} tools unlocked</span>
            <span className="chip">📄 8 areas from your PDF + Python, DSA, ML, Cloud, Career</span>
          </div>
        </div>
        <Ring value={skills.length ? done / skills.length : 0} size={110} stroke={9} label={`${Math.round((skills.length ? done / skills.length : 0) * 100)}%`} />
      </header>

      <h2 className="sec-title">🧰 Tech stack <span className="muted small">lights up as you earn the skills behind it</span></h2>
      <Magnify className="tech-wall">
        {tech.map((t, i) => (
          <div key={t.name} className={`tech ${t.lit ? "lit" : ""}`} style={{ ["--i" as string]: i, ["--p" as string]: t.done / t.total }} title={`${t.done}/${t.total} related skills`}>
            <span className="tech-ico">{t.icon}</span>
            <b>{t.name}</b>
            <span className="tech-bar"><span /></span>
          </div>
        ))}
      </Magnify>

      <h2 className="sec-title" style={{ marginTop: "2rem" }}>🌳 Skill areas <span className="muted small">tap an area to focus it · tap a skill to mark it earned</span></h2>
      <Magnify className="area-grid" max={0.18}>
        {areas.map((a, i) => {
          const list = byArea.get(a)!;
          const d = list.filter((s) => s.done).length;
          return (
            <Link key={a} href={sel === a ? "/skills" : `/skills?area=${encodeURIComponent(a)}#area`} scroll={false}
              className={`area-tile ${d ? "lit" : ""} ${sel === a ? "active" : ""}`} style={{ ["--h" as string]: hueOf(a), ["--i" as string]: i }}>
              <Ring value={d / list.length} size={54} stroke={5} hue={hueOf(a)} label={ICON[a] ?? "✦"} />
              <div><b>{a}</b><span className="muted small">{d}/{list.length}{SOURCE_A.has(a) ? " · PDF" : ""}</span></div>
            </Link>
          );
        })}
      </Magnify>

      <div id="area" className="stack" style={{ gap: "1rem", marginTop: "1.25rem" }}>
        {(sel ? [sel] : areas).map((a) => {
          const list = byArea.get(a)!;
          return (
            <section key={a} className="card area-card" style={{ ["--h" as string]: hueOf(a) }}>
              <div className="card-head">
                <h2 className="area-title">{ICON[a] ?? "✦"} {a} {SOURCE_A.has(a) && <span className="chip">📄 PDF area</span>}</h2>
                <span className="muted small mono">{list.filter((s) => s.done).length}/{list.length}</span>
              </div>
              <div className="skill-grid">
                {list.map((s, i) => (
                  <SkillChip key={s.line} line={s.line} raw={s.raw} done={s.done} star={s.star} name={s.name} note={s.note} ex={s.ex} link={s.link} hue={hueOf(s.area)} i={i} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
