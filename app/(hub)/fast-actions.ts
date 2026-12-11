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
