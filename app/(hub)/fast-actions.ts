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
