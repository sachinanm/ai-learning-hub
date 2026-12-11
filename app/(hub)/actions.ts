"use server";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { config, paths } from "@/lib/config";
import { fileTitle, nowHM, slugify, todayISO } from "@/lib/dates";
import { readFile, updateFile, writeFile } from "@/lib/store";
import { addCheckin, addWin, appendDailyLog, frontmatter, toggleObjective } from "@/lib/vault";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (to: string, msg: string) => redirect(`${to}${to.includes("?") ? "&" : "?"}saved=${encodeURIComponent(msg)}`);

/** Run a vault write; on failure, come back with a visible error instead of a crash page. */
async function attempt(fn: () => Promise<unknown>, to: string) {
  try { await fn(); return true; } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[action]", msg);
    back(to, `⚠️ Could not save: ${msg.slice(0, 180)}`);
    return false;
  }
}

export async function toggleObjectiveAction(form: FormData) {
  await requireAuth();
  const to = str(form, "back") || "/";
  await attempt(() => toggleObjective(Number(str(form, "line")), str(form, "text")), to);
  redirect(to);
}

export async function checkinAction(form: FormData) {
  await requireAuth();
  const date = str(form, "date") || todayISO();
  const hours = Math.max(0, Math.min(24, Number(str(form, "hours")) || 0));
  const focus = str(form, "focus");
  const built = str(form, "built");
  const blockers = str(form, "blockers");
  const mood = str(form, "mood");
  const win = str(form, "win");

  await addCheckin({ date, hours, focus, built, mood });
  const section = [
    `## Dashboard check-in (${nowHM()})`,
    `- **Hours:** ${hours}`,
    focus && `- **Focus:** ${focus}`,
    built && `- **Built / learned:** ${built}`,
    blockers && `- **Blockers / questions:** ${blockers}`,
    mood && `- **Energy (1-5):** ${mood}`,
    win && `- **Win:** ${win}`,
  ].filter(Boolean).join("\n");
  await appendDailyLog(date, section, hours);
  if (win) {
    await addWin({ date, win, category: str(form, "winCategory") || "Learning", evidence: str(form, "winEvidence"), isPublic: form.get("winPublic") === "on" });
  }
  back("/", `Logged ${hours}h for ${date}${win ? " and saved your win" : ""}.`);
}

export async function captureAction(form: FormData) {
  await requireAuth();
  const kind = str(form, "kind") || "note";
  const body = str(form, "body");
  const title = str(form, "title") || body.split("\n")[0].slice(0, 60) || "Quick note";
  const tags = str(form, "tags").split(/[,\s]+/).filter(Boolean).map((t) => t.replace(/^#/, ""));
  const date = todayISO();
  const p = `${paths.inbox}/${date} ${nowHM().replace(":", "")} - ${fileTitle(title)}.md`;
  const fm = frontmatter({ type: "inbox", kind, created: `${date} ${nowHM()}`, status: "new", tags: [kind, ...tags] });
  await writeFile(p, `${fm}\n# ${title}\n\n${body}\n`, `capture ${kind}: ${title.slice(0, 40)}`);
  back("/capture", `Saved to ${paths.inbox}.`);
}

export async function addEventAction(form: FormData) {
  await requireAuth();
  const title = str(form, "title");
  const date = str(form, "date");
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) back("/events", "Title and date are required.");
  const fm = frontmatter({
    type: "event", title, date, time: str(form, "time"), duration: Number(str(form, "duration")) || 60,
    kind: str(form, "kind") || "study", link: /^https?:\/\//i.test(str(form, "link")) ? str(form, "link") : "",
  });
  await writeFile(`${paths.events}/${date} - ${fileTitle(title)}.md`, `${fm}\n# ${title}\n\n${str(form, "notes")}\n`, `event ${date}: ${title.slice(0, 40)}`);
  back("/events", `Added "${title}".`);
}

export async function newThreadAction(form: FormData) {
  await requireAuth();
  const title = str(form, "title");
  if (!title) back("/discuss", "A title is required.");
  const date = todayISO();
  const slug = `${date}-${slugify(title)}`;
  const fm = frontmatter({ type: "discussion", title, created: date, status: "open", topic: str(form, "topic") });
  await writeFile(`${paths.discussions}/${slug}.md`, `${fm}\n# ${title}\n\n${str(form, "body")}\n`, `discussion: ${title.slice(0, 40)}`);
  redirect(`/discuss/${slug}`);
}

export async function replyAction(form: FormData) {
  await requireAuth();
  const slug = str(form, "slug");
  const body = str(form, "body");
  if (!/^[a-z0-9-]+$/.test(slug) || !body) redirect(`/discuss/${slug}`);
  const author = str(form, "author") || config.ownerName;
  const p = `${paths.discussions}/${slug}.md`;
  await updateFile(p, (cur) => {
    if (!cur) throw new Error("Thread not found");
    return `${cur.replace(/\s*$/, "")}\n\n### ${todayISO()} ${nowHM()} · ${author}\n\n${body}\n`;
  }, `reply in ${slug}`);
  redirect(`/discuss/${slug}`);
}

export async function setThreadStatusAction(form: FormData) {
  await requireAuth();
  const slug = str(form, "slug");
  const status = str(form, "status") === "closed" ? "closed" : "open";
  if (!/^[a-z0-9-]+$/.test(slug)) redirect("/discuss");
  await updateFile(`${paths.discussions}/${slug}.md`, (cur) => {
    if (!cur) throw new Error("Thread not found");
    return cur.replace(/^status:.*$/m, `status: ${JSON.stringify(status)}`);
  }, `${status} ${slug}`);
  redirect(`/discuss/${slug}`);
}

export async function addWinAction(form: FormData) {
  await requireAuth();
  const win = str(form, "win");
  if (!win) back("/wins", "Describe the win first.");
  await addWin({ date: str(form, "date") || todayISO(), win, category: str(form, "category") || "Learning", evidence: str(form, "evidence"), isPublic: form.get("isPublic") === "on" });
  back("/wins", "Win saved.");
}

export async function addProjectAction(form: FormData) {
  await requireAuth();
  const title = str(form, "title");
  if (!title) back("/projects", "Project title is required.");
  const fm = frontmatter({
    type: "portfolio-project", title, summary: str(form, "summary"), status: str(form, "status") || "in-progress",
    stack: str(form, "stack").split(",").map((s) => s.trim()).filter(Boolean), repo: /^https?:\/\//i.test(str(form, "repo")) ? str(form, "repo") : "", demo: /^https?:\/\//i.test(str(form, "demo")) ? str(form, "demo") : "",
    public: form.get("public") === "on", started: todayISO(),
  });
  await writeFile(`${paths.portfolio}/Projects/${fileTitle(title)}.md`, `${fm}\n# ${title}\n\n${str(form, "details")}\n`, `portfolio project: ${title.slice(0, 40)}`);
  back("/projects", `Project "${title}" added.`);
}

export async function agentDecisionAction(form: FormData) {
  await requireAuth();
  const p = str(form, "path");
  const decision = str(form, "decision") === "approved" ? "approved" : "rejected";
  if (!p.startsWith(`${paths.agentQueue}/`) || p.includes("..")) redirect("/jarvis");
  const existing = await readFile(p);
  if (existing) {
    await updateFile(p, (cur) => (cur ?? "").replace(/^status:.*$/m, `status: ${decision}`), `jarvis ${decision}: ${p.split("/").pop()}`);
  }
  redirect("/jarvis");
}

export async function dailyTopicAction(form: FormData) {
  await requireAuth();
  const date = str(form, "date") || todayISO();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) redirect("/");
  const title = str(form, "title") || "Daily topic";
  const take = str(form, "take");
  const news = str(form, "news");
  const slug = `${date}-daily-topic`;
  const p = `${paths.discussions}/${slug}.md`;
  const entry = [
    `### ${todayISO()} ${nowHM()} · ${config.ownerName}`,
    "",
    take && `**My take:** ${take}`,
    news && `\n**AI news I saw today:** ${news}`,
  ].filter(Boolean).join("\n");
  await updateFile(p, (cur) => {
    const base = cur ?? `${frontmatter({ type: "discussion", title: `Daily topic ${date}: ${title}`, created: date, status: "open", topic: "daily-topic" })}\n# ${title}\n\n${str(form, "body")}\n`;
    return take || news ? `${base.replace(/\s*$/, "")}\n\n${entry}\n` : base;
  }, `daily topic ${date}`);
  redirect(`/discuss/${slug}`);
}

export async function toggleMilestoneAction(form: FormData) {
  await requireAuth();
  const p = str(form, "path");
  const line = Number(str(form, "line"));
  const raw = str(form, "raw");
  if (!p.startsWith(`${paths.portfolio}/Projects/`) || p.includes("..")) redirect("/projects");
  await updateFile(p, (cur) => {
    if (!cur) throw new Error("Project not found");
    const eol = cur.includes("\r\n") ? "\r\n" : "\n";
    const lines = cur.split(/\r?\n/);
    if (lines[line] !== raw) throw new Error("Project changed since page load; refresh and retry.");
    lines[line] = /\[\s\]/.test(raw) ? raw.replace("[ ]", "[x]") : raw.replace(/\[[xX]\]/, "[ ]");
    return lines.join(eol);
  }, `milestone in ${p.split("/").pop()}`);
  redirect("/projects");
}

export async function toggleSkillAction(form: FormData) {
  await requireAuth();
  const { GAME_MAP } = await import("@/lib/gamemap");
  const line = Number(str(form, "line"));
  const raw = String(form.get("raw") ?? "");
  const level = str(form, "level");
  await attempt(() => updateFile(GAME_MAP, (cur) => {
    if (!cur) throw new Error("Game-Map.md not found");
    const eol = cur.includes("\r\n") ? "\r\n" : "\n";
    const lines = cur.split(/\r?\n/);
    if (lines[line] !== raw) throw new Error("Game map changed since page load; refresh and retry.");
    lines[line] = /\[\s\]/.test(raw) ? raw.replace("[ ]", "[x]") : raw.replace(/\[[xX]\]/, "[ ]");
    return lines.join(eol);
  }, "skill toggled on game map"), "/progress");
  redirect(`/progress${level ? `?level=${encodeURIComponent(level)}` : ""}#level`);
}
