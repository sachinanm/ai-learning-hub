"use server";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { GAME_MAP } from "@/lib/gamemap";
import { updateFile } from "@/lib/store";
import { toggleObjective } from "@/lib/vault";

type Res = { ok: true; raw?: string } | { ok: false; error: string };
const err = (e: unknown): Res => ({ ok: false, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });

/** Instant-UI variants: no redirect, return the result so the client can keep its optimistic state. */
export async function toggleSkillFast(line: number, raw: string): Promise<Res> {
  await requireAuth();
  const next = /\[\s\]/.test(raw) ? raw.replace("[ ]", "[x]") : raw.replace(/\[[xX]\]/, "[ ]");
  try {
    await updateFile(GAME_MAP, (cur) => {
      if (!cur) throw new Error("Game-Map.md not found");
      const eol = cur.includes("\r\n") ? "\r\n" : "\n";
      const lines = cur.split(/\r?\n/);
      if (lines[line] !== raw) throw new Error("Game map changed since page load; refresh and retry.");
      lines[line] = next;
      return lines.join(eol);
    }, "skill toggled on game map");
    revalidatePath("/progress");
    return { ok: true, raw: next };
  } catch (e) { return err(e); }
}

export async function toggleObjectiveFast(line: number, text: string): Promise<Res> {
  await requireAuth();
  try {
    await toggleObjective(line, text);
    revalidatePath("/");
    return { ok: true };
  } catch (e) { return err(e); }
}

export async function toggleMilestoneFast(path: string, line: number, raw: string): Promise<Res> {
  await requireAuth();
  const { paths } = await import("@/lib/config");
  if (!path.startsWith(`${paths.portfolio}/Projects/`) || path.includes("..")) return { ok: false, error: "Not a project file" };
  const next = /\[\s\]/.test(raw) ? raw.replace("[ ]", "[x]") : raw.replace(/\[[xX]\]/, "[ ]");
  try {
    await updateFile(path, (cur) => {
      if (!cur) throw new Error("Project not found");
      const eol = cur.includes("\r\n") ? "\r\n" : "\n";
      const lines = cur.split(/\r?\n/);
      if (lines[line] !== raw) throw new Error("Project changed since page load; refresh and retry.");
      lines[line] = next;
      return lines.join(eol);
    }, `milestone in ${path.split("/").pop()}`);
    revalidatePath("/projects");
    return { ok: true, raw: next };
  } catch (e) { return err(e); }
}

/** Tick/untick a certification row ("| [ ] | …") in the certification roadmap note. */
export async function toggleCertFast(line: number, raw: string): Promise<Res> {
  await requireAuth();
  const { CERT_FILE } = await import("@/lib/practice");
  const next = /\[\s\]/.test(raw) ? raw.replace("[ ]", "[x]") : raw.replace(/\[[xX]\]/, "[ ]");
  try {
    await updateFile(CERT_FILE, (cur) => {
      if (!cur) throw new Error("Certification note not found");
      const eol = cur.includes("\r\n") ? "\r\n" : "\n";
      const lines = cur.split(/\r?\n/);
      if (lines[line] !== raw) throw new Error("Note changed since page load; refresh and retry.");
      lines[line] = next;
      return lines.join(eol);
    }, "certification ticked");
    revalidatePath("/practice");
    return { ok: true, raw: next };
  } catch (e) { return err(e); }
}

/** Change the solved count for one NeetCode pattern by delta (creates the tracker on first use). */
export async function bumpDsaFast(pattern: string, delta: number): Promise<Res> {
  await requireAuth();
  const { DSA_FILE, NEETCODE, dsaTemplate } = await import("@/lib/practice");
  const p = NEETCODE.find(([n]) => n === pattern);
  if (!p) return { ok: false, error: "Unknown pattern" };
  try {
    await updateFile(DSA_FILE, (cur) => {
      const text = cur ?? dsaTemplate();
      const eol = text.includes("\r\n") ? "\r\n" : "\n";
      const lines = text.split(/\r?\n/);
      const esc = pattern.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      const i = lines.findIndex((l) => new RegExp(`^\\s*-\\s+${esc}:\\s*\\d+\\s*/`).test(l));
      const curN = i >= 0 ? Number(lines[i].match(/:\s*(\d+)/)?.[1] ?? 0) : 0;
      const n = Math.max(0, Math.min(p[1], curN + delta));
      const row = `- ${pattern}: ${n}/${p[1]}`;
      if (i >= 0) lines[i] = row; else lines.push(row);
      return lines.join(eol);
    }, `DSA ${pattern} ${delta > 0 ? "+" : ""}${delta}`);
    revalidatePath("/practice");
    return { ok: true };
  } catch (e) { return err(e); }
}

/** One-tap win logging. If it came from the mentor's candidates file, tick that line too. */
export async function logWinFast(win: string, category: string, evidence: string, isPublic: boolean, candLine?: number, candRaw?: string): Promise<Res> {
  await requireAuth();
  const { addWin } = await import("@/lib/vault");
  const { todayISO } = await import("@/lib/dates");
  const w = win.trim().slice(0, 300);
  if (!w) return { ok: false, error: "Write the win first." };
  const cat = ["Learning", "Project", "Certification", "Content", "Interview", "Career"].includes(category) ? category : "Learning";
  const ev = /^https?:\/\//i.test(evidence.trim()) ? evidence.trim() : evidence.trim().slice(0, 200);
  try {
    await addWin({ date: todayISO(), win: w, category: cat, evidence: ev, isPublic });
    if (typeof candLine === "number" && candRaw) {
      const { CANDIDATES_FILE } = await import("@/lib/wincandidates");
      await updateFile(CANDIDATES_FILE, (cur) => {
        if (!cur) return cur ?? "";
        const eol = cur.includes("\r\n") ? "\r\n" : "\n";
        const lines = cur.split(/\r?\n/);
        if (lines[candLine] === candRaw) lines[candLine] = candRaw.replace("[ ]", "[x]");
        return lines.join(eol);
      }, "win candidate logged");
    }
    revalidatePath("/wins");
    return { ok: true };
  } catch (e) { return err(e); }
}

/** Create a post draft in 09 Build in Public. Nothing is ever published by the app; Sachin posts it himself. */
export async function createPostFast(title: string, platform: string, text: string, status: string): Promise<Res> {
  await requireAuth();
  const { writeFile } = await import("@/lib/store");
  const { frontmatter } = await import("@/lib/vault");
  const { todayISO, fileTitle } = await import("@/lib/dates");
  const { POSTS_DIR, STATUSES } = await import("@/lib/posts");
  const t = title.trim().slice(0, 100) || text.trim().split("\n")[0].slice(0, 60) || "Untitled post";
  const pf = ["LinkedIn", "X", "Both"].includes(platform) ? platform : "LinkedIn";
  const st = (STATUSES as readonly string[]).includes(status) ? status : "draft";
  const date = todayISO();
  try {
    const path = `${POSTS_DIR}/${date} - ${pf} - ${fileTitle(t)}.md`;
    await writeFile(path, `${frontmatter({ type: "social-post", platform: pf, status: st, "post-date": date })}\n# ${t}\n\n${text.trim()}\n`, `post ${st}: ${t.slice(0, 40)}`);
    revalidatePath("/posts");
    return { ok: true, raw: path };
  } catch (e) { return err(e); }
}

/** Move a post along idea → draft → ready → posted (optionally with the live link). Only touches front matter lines. */
export async function setPostStatusFast(path: string, status: string, link?: string): Promise<Res> {
  await requireAuth();
  const { POSTS_DIR, STATUSES } = await import("@/lib/posts");
  if (!path.startsWith(`${POSTS_DIR}/`) || path.includes("..") || !path.endsWith(".md")) return { ok: false, error: "Bad path" };
  if (!(STATUSES as readonly string[]).includes(status)) return { ok: false, error: "Bad status" };
  const url = link && /^https?:\/\//i.test(link.trim()) ? link.trim() : "";
  try {
    await updateFile(path, (cur) => {
      if (!cur) throw new Error("Post not found");
      const eol = cur.includes("\r\n") ? "\r\n" : "\n";
      const m = cur.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!m) throw new Error("Post has no front matter");
      let fm = m[1].split(/\r?\n/).filter((l) => !/^status:/.test(l) && !(url && /^link:/.test(l)));
      fm.push(`status: ${status}`);
      if (url) fm.push(`link: ${JSON.stringify(url)}`);
      if (status === "posted" && !fm.some((l) => /^posted-at:/.test(l))) fm.push(`posted-at: ${JSON.stringify(new Date().toISOString().slice(0, 16))}`);
      fm = fm.filter(Boolean);
      return cur.replace(m[0], `---${eol}${fm.join(eol)}${eol}---`);
    }, `post → ${status}`);
    revalidatePath("/posts");
    return { ok: true };
  } catch (e) { return err(e); }
}

/** Save a find (reel / video / post / PDF link) to 16-Resources/Finds. */
export async function addFindFast(url: string, title: string, area: string, note: string): Promise<Res> {
  await requireAuth();
  const { writeFile } = await import("@/lib/store");
  const { frontmatter } = await import("@/lib/vault");
  const { todayISO, fileTitle } = await import("@/lib/dates");
  const { FINDS_DIR, sourceOf } = await import("@/lib/finds");
  const u = /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
  const t = title.trim().slice(0, 100) || (u ? `${sourceOf(u)} find` : note.trim().split("\n")[0].slice(0, 60)) || "Find";
  const now = new Date();
  const hm = new Intl.DateTimeFormat("en-GB", { timeZone: process.env.APP_TZ ?? "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).replace(":", "");
  const date = todayISO();
  try {
    const path = `${FINDS_DIR}/${date} ${hm} - ${fileTitle(t)}.md`;
    await writeFile(path, `${frontmatter({ type: "find", source: sourceOf(u), url: u, area: area.slice(0, 40), status: "inbox", created: date })}\n# ${t}\n\n${note.trim()}\n`, `find: ${t.slice(0, 40)}`);
    revalidatePath("/finds");
    return { ok: true, raw: path };
  } catch (e) { return err(e); }
}

export async function setFindStatusFast(path: string, status: string): Promise<Res> {
  await requireAuth();
  const { FINDS_DIR, FIND_STATUSES } = await import("@/lib/finds");
  if (!path.startsWith(`${FINDS_DIR}/`) || path.includes("..") || !path.endsWith(".md")) return { ok: false, error: "Bad path" };
  if (!(FIND_STATUSES as readonly string[]).includes(status)) return { ok: false, error: "Bad status" };
  try {
    await updateFile(path, (cur) => {
      if (!cur) throw new Error("Find not found");
      const eol = cur.includes("\r\n") ? "\r\n" : "\n";
      const m = cur.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!m) throw new Error("No front matter");
      const fm = m[1].split(/\r?\n/).filter((l) => !/^status:/.test(l));
      fm.push(`status: ${status}`);
      return cur.replace(m[0], `---${eol}${fm.join(eol)}${eol}---`);
    }, `find → ${status}`);
    revalidatePath("/finds");
    return { ok: true };
  } catch (e) { return err(e); }
}

/** Auto-log a focus stretch when a break starts (ledger row + daily-log section). */
export async function logFocusFast(hours: number): Promise<Res> {
  await requireAuth();
  const h = Math.round(Math.max(0, Math.min(12, Number(hours) || 0)) * 100) / 100;
  if (h < 0.05) return { ok: true };
  const { mergeFocusLog } = await import("@/lib/vault");
  const { todayISO } = await import("@/lib/dates");
  const date = todayISO();
  const hm = new Intl.DateTimeFormat("en-GB", { timeZone: process.env.APP_TZ ?? "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  try {
    await mergeFocusLog(date, h, hm);
    revalidatePath("/");
    return { ok: true };
  } catch (e) { return err(e); }
}

/** Shared focus-timer state (so phone and laptop see one timer). Stored as JSON in the vault; only state changes are written. */
const FOCUS_FILE = "00-Dashboard/Focus-Timer.json";
export async function getFocusStateFast(): Promise<{ ok: true; state: Record<string, unknown> | null } | { ok: false; error: string }> {
  await requireAuth();
  try {
    const { readFile } = await import("@/lib/store");
    const raw = await readFile(FOCUS_FILE);
    return { ok: true, state: raw ? JSON.parse(raw) : null };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : String(e) }; }
}
export async function saveFocusStateFast(state: Record<string, unknown>): Promise<{ ok: true; state: Record<string, unknown> } | { ok: false; error: string }> {
  await requireAuth();
  const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : null);
  const clean = {
    date: String(state.date ?? "").slice(0, 10), running: !!state.running, startedAt: num(state.startedAt), accumulated: num(state.accumulated) ?? 0,
    logged: num(state.logged) ?? 0, onBreak: !!state.onBreak, breakStartedAt: num(state.breakStartedAt), breakMs: num(state.breakMs) ?? 0,
    breaks: num(state.breaks) ?? 0, nudgeMin: num(state.nudgeMin) ?? 50, updatedAt: num(state.updatedAt) ?? Date.now(),
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean.date)) return { ok: false, error: "Bad date" };
  let winner: Record<string, unknown> = clean;
  try {
    await updateFile(FOCUS_FILE, (cur) => {
      try {
        const prev = cur ? JSON.parse(cur) : null;
        // Last change wins; never overwrite a newer state from another device.
        if (prev && prev.date === clean.date && Number(prev.updatedAt) > clean.updatedAt) { winner = prev; return cur!; }
      } catch {}
      return JSON.stringify(clean, null, 2) + "\n";
    }, `focus timer ${clean.running ? "running" : clean.onBreak ? "break" : "paused"}`);
    return { ok: true, state: winner };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : String(e) }; }
}

/** Mission step ticks, shared across devices: `00-Dashboard/Mission-Steps.json` maps a day key to ticked step indexes. */
const MISSION_FILE = "00-Dashboard/Mission-Steps.json";
type Steps = Record<string, number[]>;
const okKey = (k: string) => typeof k === "string" && k.length > 0 && k.length <= 80;
export async function getMissionStepsFast(key: string): Promise<{ ok: true; done: number[] } | { ok: false; error: string }> {
  await requireAuth();
  if (!okKey(key)) return { ok: false, error: "Bad key" };
  try {
    const { readFile } = await import("@/lib/store");
    const raw = await readFile(MISSION_FILE);
    const all = (raw ? JSON.parse(raw) : {}) as Steps;
    return { ok: true, done: Array.isArray(all[key]) ? all[key] : [] };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : String(e) }; }
}
/** Sets one step on/off (atomic per step, so two devices ticking different steps never clobber each other). `merge` adds a whole list (one-time migration from this device). */
export async function setMissionStepFast(key: string, step: number, on: boolean, merge?: number[]): Promise<{ ok: true; done: number[] } | { ok: false; error: string }> {
  await requireAuth();
  if (!okKey(key) || !Number.isInteger(step) || step < -1 || step > 50) return { ok: false, error: "Bad step" };
  let done: number[] = [];
  try {
    await updateFile(MISSION_FILE, (cur) => {
      let all: Steps = {};
      try { all = cur ? JSON.parse(cur) : {}; } catch {}
      const set = new Set((all[key] ?? []).filter((n) => Number.isInteger(n)));
      for (const n of merge ?? []) if (Number.isInteger(n) && n >= 0 && n <= 50) set.add(n);
      if (step >= 0) { if (on) set.add(step); else set.delete(step); }
      done = [...set].sort((a, b) => a - b);
      all[key] = done;
      const keys = Object.keys(all);
      for (const k of keys.slice(0, Math.max(0, keys.length - 60))) delete all[k]; // keep the file small
      return JSON.stringify(all, null, 2) + "\n";
    }, `mission steps ${key}`);
    return { ok: true, done };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : String(e) }; }
}
