/** Emoji icon per tech name (shared by the orbit and the skill radar). */
export const ICON: Record<string, string> = {
  n8n: "🔗", "make / zapier": "⚡", zapier: "⚡", flowise: "🧩", langflow: "🧩", dify: "🧩", "power automate": "🔄", "copilot studio": "🤖",
  "weights": "⚖️", evidently: "📉", dvc: "🗂️", calculus: "∫", "linear algebra": "📐", probability: "🎲", "inferential": "📊", "descriptive": "📈", statistics: "📊", "core concepts": "🧠", "supervised": "🎯", unsupervised: "🧩", "deep learning": "🧠", "classic nlp": "📝", "ml pipelines": "🏭", scipy: "🔬", evaluation: "📏", embeddings: "🧲",
  python: "🐍", sql: "🗃️", typescript: "🟦", rust: "🦀", pydantic: "📐", pytest: "🧪", httpx: "🌐", fastapi: "⚡", pandas: "🐼", numpy: "🔢", "scikit-learn": "📊", pytorch: "🔥",
  hugging: "🤗", streamlit: "🖥️", polars: "🐻‍❄️", claude: "🧠", openai: "💬", "open-weight": "🦙", embedding: "🧲", speech: "🎙️", qdrant: "🗄️", pgvector: "🐘", redis: "🟥", bm25: "🔎",
  pinecone: "🌲", neo4j: "🕸️", "raw": "🔁", orchestration: "🎼", langgraph: "🕸️", mcp: "🔌", "claude agent": "🛠️", crewai: "👥", a2a: "📡", "custom eval": "📏", ragas: "🧮",
  langfuse: "🔭", guardrails: "🛡️", vllm: "🚀", ollama: "🦙", quantization: "🪶", aws: "☁️", docker: "🐳", "github actions": "🔁", git: "🌿", linux: "🐚", kubernetes: "☸️",
  terraform: "🧱", bedrock: "🪨", sagemaker: "🧪", lambda: "λ", ec2: "🖥️", ecs: "📦", s3: "🪣", dynamodb: "⚡", rds: "🐘", iam: "🔐", vpc: "🛰️", cloudwatch: "📈", "api gateway": "🚪", sqs: "📨", sns: "📣", "step functions": "🪜", kms: "🔑", cloudfront: "🌍", opensearch: "🔎", "global infra": "🌐", "shared resp": "🤝", "well-architected": "🏛️", cost: "💰", "least privilege": "🔐", azure: "🔷", "message queues": "📨", kafka: "📮", spark: "✨", "claude code": "⌨️", "agent skills": "📜", mlflow: "🧬",
};
export const iconFor = (n: string) => { const l = n.toLowerCase(); const k = Object.keys(ICON).sort((a, b) => b.length - a.length).find((k) => l.startsWith(k) || l.includes(k)); return k ? ICON[k] : "✦"; };
