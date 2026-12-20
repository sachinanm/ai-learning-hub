import Link from "next/link";
import Ring from "@/components/Ring";
import Magnify from "@/components/Magnify";
import Honeycomb from "@/components/Honeycomb";
import TechOrbit from "@/components/TechOrbit";
import SkillRadar from "@/components/SkillRadar";
import { getCerts } from "@/lib/practice";
import { getTechStack } from "@/lib/techstack";
import SkillChip from "@/components/SkillChip";
import { AREAS, getGameMap, hueOf, type Skill } from "@/lib/gamemap";

/** Tech stack bubbles [icon, name, category, matcher]. A bubble lights up once a roadmap skill matching it is ticked. */
const CATS: Record<string, number> = { Languages: 48, Backend: 160, "LLM & Agents": 265, "Data & RAG": 300, "ML": 230, "Ops & Cloud": 25 };
const TECH: [string, string, string, RegExp][] = [
  ["🐍", "Python", "Languages", /python|comprehension|generator|decorator|asyncio|pathlib|oop/i],
  ["🗃️", "SQL", "Languages", /\bsql\b|joins|window function/i],
  ["🟦", "TypeScript", "Languages", /typescript|next\.js/i],
  ["🦀", "Rust", "Languages", /\brust\b/i],
  ["🐚", "Linux / Shell", "Languages", /linux|shell|bash/i],
  ["🧪", "pytest", "Backend", /pytest|test/i],
  ["📐", "Pydantic", "Backend", /pydantic|structured output/i],
  ["⚡", "FastAPI", "Backend", /fastapi|http & rest|api design/i],
  ["🐘", "PostgreSQL", "Backend", /postgres|transaction|index/i],
  ["🟥", "Redis", "Backend", /redis|cach/i],
  ["📨", "Queues / Kafka", "Backend", /message queue|kafka|background job|queue-based/i],
  ["🌿", "Git", "Backend", /\bgit\b/i],
  ["🧠", "LLM APIs", "LLM & Agents", /function calling|system prompt|prompt caching|streaming|reasoning model/i],
  ["🔤", "Tokenizers", "LLM & Agents", /tokeniz/i],
  ["🤖", "Agent loop", "LLM & Agents", /agent loop|react\b|tool calling|planning/i],
  ["🎼", "Orchestration", "LLM & Agents", /orchestrat|multi-agent|handoff|a2a/i],
  ["🕸️", "LangGraph", "LLM & Agents", /langgraph|langchain|state & checkpoint/i],
  ["👥", "CrewAI / AutoGen", "LLM & Agents", /crewai|autogen/i],
  ["🔌", "MCP", "LLM & Agents", /\bmcp\b/i],
  ["🛡️", "Guardrails", "LLM & Agents", /guardrail|injection|jailbreak|pii/i],
  ["📏", "Evals", "LLM & Agents", /golden|llm as a judge|faithfulness|eval/i],
  ["🧲", "Embeddings", "Data & RAG", /embedding|cosine/i],
  ["🗄️", "Vector DBs", "Data & RAG", /vector database|pgvector|hnsw|qdrant/i],
  ["🔎", "Hybrid search", "Data & RAG", /bm25|hybrid|rerank/i],
  ["🦙", "LlamaIndex", "Data & RAG", /llamaindex/i],
  ["🐼", "pandas", "Data & RAG", /pandas/i],
  ["📊", "scikit-learn", "ML", /regression|xgboost|gradient boost|classif|sklearn/i],
  ["🔥", "PyTorch", "ML", /pytorch|neural net|backprop|transformer/i],
  ["🤗", "Hugging Face", "ML", /hugging face/i],
  ["🪶", "LoRA", "ML", /lora|fine-tun/i],
  ["🦙", "Ollama", "ML", /ollama|gguf|local model/i],
  ["🚀", "vLLM", "Ops & Cloud", /vllm|batching|pagedattention/i],
  ["🐳", "Docker", "Ops & Cloud", /docker/i],
  ["🔁", "CI/CD", "Ops & Cloud", /ci\s*\/\s*cd|evals in ci|github actions/i],
  ["🔭", "Tracing", "Ops & Cloud", /tracing|observab/i],
  ["☁️", "AWS", "Ops & Cloud", /aws|bedrock|lambda|s3/i],
  ["☸️", "Kubernetes", "Ops & Cloud", /kubernetes|k8s/i],
  ["🧱", "Terraform", "Ops & Cloud", /terraform|infrastructure as code/i],
  ["🧬", "MLflow", "Ops & Cloud", /mlflow|model versioning|drift/i],
  ["🖥️", "Streamlit", "Ops & Cloud", /streamlit|gradio/i],
];

const SOURCE_A = new Set(["Backend", "LLM", "RAG", "Agents", "Evals", "AI System Design", "AI Security", "Deployment"]);
const ICON: Record<string, string> = { Python: "🐍", DSA: "🧩", Backend: "🧱", LLM: "🧠", RAG: "📚", Agents: "🤖", Evals: "📏", "AI System Design": "🏗️", "AI Security": "🛡️", Deployment: "🚀", ML: "🥋", Cloud: "☁️", Career: "💼" };

export default async function Skills({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area: pick } = await searchParams;
  const game = await getGameMap();
  if (!game) return <p className="muted">No Game-Map.md yet.</p>;
  const skills = game.levels.flatMap((l) => l.skills);
  const [stack, certs] = await Promise.all([getTechStack(skills), getCerts()]);
  const byArea = new Map<string, Skill[]>();
  for (const s of skills) byArea.set(s.area, [...(byArea.get(s.area) ?? []), s]);
  const areas = [...byArea.keys()].sort((a, b) => ((AREAS.indexOf(a as never) + 99) % 99) - ((AREAS.indexOf(b as never) + 99) % 99));
  const sel = pick && byArea.has(pick) ? pick : undefined;
  const done = skills.filter((s) => s.done).length;
  const tech = TECH.map(([icon, name, cat, re]) => {
    const m = skills.filter((s) => re.test(`${s.name} ${s.note} ${s.ex}`));
    const d = m.filter((s) => s.done).length;
    return { icon, name, cat, hue: CATS[cat], total: m.length, done: d, lit: d > 0 };
  });
  const inPlan = tech.filter((t) => t.total > 0);

  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">SKILL WALL</div>
          <h1>Your <span className="grad-text">tech stack</span> and skills</h1>
          <div className="chips">
            <span className="chip accent">✨ {done}/{skills.length} skills earned</span>
            <span className="chip">🧰 {stack ? `${stack.filter((t) => t.done).length}/${stack.length}` : `${tech.filter((t) => t.lit).length}/${inPlan.length}`} tools lit</span>
            <span className="chip">📄 8 areas from your PDF + Python, DSA, ML, Cloud, Career</span>
          </div>
        </div>
        <Ring value={skills.length ? done / skills.length : 0} size={110} stroke={9} label={`${Math.round((skills.length ? done / skills.length : 0) * 100)}%`} />
      </header>

      <SkillRadar game={game} stack={stack ?? []} certs={certs.filter((c) => !c.free)} />

      <h2 className="sec-title">🪐 Tech stack <span className="muted small">core in the centre · tap a planet · lights up as you earn it</span></h2>
      {stack?.length ? <TechOrbit items={stack} /> : (<>
      <div className="hc-legend">
        {Object.entries(CATS).map(([c, h]) => <span key={c} className="chip" style={{ ["--h" as string]: h }}><i className="dot" />{c}</span>)}
        <span className="chip"><i className="dot off" />not in plan yet</span>
      </div>
      <Honeycomb cells={tech} />
      </>)}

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
