import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { config } from "./config";

/**
 * Storage layer. All paths are relative to the journey folder (config.vaultRoot).
 * Production: GitHub Contents API (every write is a commit, which Obsidian Git pulls).
 * Development: a local folder (LOCAL_VAULT_DIR).
 */
export type Entry = { name: string; path: string; type: "file" | "dir" };

function safe(rel: string): string {
  const clean = rel.replace(/\\/g, "/").replace(/^\/+/, "");
  if (clean.split("/").some((s) => s === ".." || s === ".")) throw new Error("Invalid path");
  return clean;
}

// LOCAL_VAULT_DIR wins when set (dev only); production leaves it unset.
const useLocal = () => !!config.localVaultDir;

export function storageConfigured(): boolean {
  return useLocal() || (!!config.githubToken && !!config.vaultRepo);
}

// ---------- GitHub backend ----------
const API = "https://api.github.com";

function repoPath(rel: string) {
  const full = [config.vaultRoot, safe(rel)].filter(Boolean).join("/");
  return full.split("/").map(encodeURIComponent).join("/");
}

async function gh(url: string, init: RequestInit = {}) {
  return fetch(`${API}${url}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${config.githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers ?? {}),
    },
  });
}

async function ghGet(rel: string): Promise<{ content: string; sha: string } | null> {
  const res = await gh(`/repos/${config.vaultRepo}/contents/${repoPath(rel)}?ref=${encodeURIComponent(config.vaultBranch)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub read failed (${res.status}) for ${rel}`);
  const data = await res.json();
  if (Array.isArray(data)) return null;
  let content: string;
  if (data.content) {
    content = Buffer.from(data.content, "base64").toString("utf8");
  } else {
    // Files over 1 MB come without inline content.
    const raw = await gh(`/repos/${config.vaultRepo}/git/blobs/${data.sha}`, {
      headers: { Accept: "application/vnd.github.raw" },
    });
    content = await raw.text();
  }
  return { content, sha: data.sha };
}

// ---------- Public API ----------
export async function readFile(rel: string): Promise<string | null> {
  if (useLocal()) {
    try {
      return await fs.readFile(path.join(config.localVaultDir, safe(rel)), "utf8");
    } catch {
      return null;
    }
  }
  return (await ghGet(rel))?.content ?? null;
}

export async function listDir(rel: string): Promise<Entry[]> {
  const dir = safe(rel);
  if (useLocal()) {
    try {
      const items = await fs.readdir(path.join(config.localVaultDir, dir), { withFileTypes: true });
      return items
        .filter((i) => !i.name.startsWith("."))
        .map((i) => ({
          name: i.name,
          path: dir ? `${dir}/${i.name}` : i.name,
          type: i.isDirectory() ? ("dir" as const) : ("file" as const),
        }));
    } catch {
      return [];
    }
  }
  const res = await gh(`/repos/${config.vaultRepo}/contents/${repoPath(dir)}?ref=${encodeURIComponent(config.vaultBranch)}`);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub list failed (${res.status}) for ${rel}`);
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data
    .filter((d: { name: string }) => !d.name.startsWith("."))
    .map((d: { name: string; type: string }) => ({
      name: d.name,
      path: dir ? `${dir}/${d.name}` : d.name,
      type: d.type === "dir" ? ("dir" as const) : ("file" as const),
    }));
}

/** Create or replace a file. `update` receives the current content (or null) and returns the new content. */
export async function updateFile(
  rel: string,
  update: (current: string | null) => string,
  message: string,
): Promise<void> {
  if (useLocal()) {
    const p = path.join(config.localVaultDir, safe(rel));
    let current: string | null = null;
    try {
      current = await fs.readFile(p, "utf8");
    } catch {}
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, update(current), "utf8");
    return;
  }
  // Retry on conflict (409/422) in case Obsidian pushed in between.
  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = await ghGet(rel);
    const body = {
      message: `dashboard: ${message}`,
      content: Buffer.from(update(existing?.content ?? null), "utf8").toString("base64"),
      branch: config.vaultBranch,
      ...(existing ? { sha: existing.sha } : {}),
    };
    const res = await gh(`/repos/${config.vaultRepo}/contents/${repoPath(rel)}`, {
      method: "PUT",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
    });
    if (res.ok) return;
    if (res.status !== 409 && res.status !== 422) {
      throw new Error(`GitHub write failed (${res.status}): ${await res.text()}`);
    }
  }
  throw new Error(`GitHub write conflict for ${rel}; please retry.`);
}

export async function writeFile(rel: string, content: string, message: string) {
  return updateFile(rel, () => content, message);
}

export async function appendFile(rel: string, header: string, chunk: string, message: string) {
  return updateFile(rel, (cur) => (cur ? `${cur.replace(/\s*$/, "")}\n\n${chunk}\n` : `${header}\n\n${chunk}\n`), message);
}

/** Find a note by Obsidian link target (file name without .md), anywhere in the journey folder. */
export async function findNote(target: string): Promise<string | null> {
  const want = target.replace(/\.md$/, "").split("/").pop()!.toLowerCase();
  if (useLocal()) {
    const walk = async (dir: string): Promise<string | null> => {
      const entries = await listDir(dir);
      for (const e of entries) if (e.type === "file" && e.name.toLowerCase() === `${want}.md`) return e.path;
      for (const e of entries) if (e.type === "dir") { const hit = await walk(e.path); if (hit) return hit; }
      return null;
    };
    return walk("");
  }
  const res = await gh(`/repos/${config.vaultRepo}/git/trees/${encodeURIComponent(config.vaultBranch)}?recursive=1`);
  if (!res.ok) return null;
  const tree = (await res.json()).tree as { path: string; type: string }[];
  const prefix = config.vaultRoot ? `${config.vaultRoot}/` : "";
  const hit = tree.find((t) => t.type === "blob" && t.path.startsWith(prefix) && t.path.toLowerCase().endsWith(`/${want}.md`))
    ?? tree.find((t) => t.type === "blob" && t.path.startsWith(prefix) && t.path.toLowerCase() === `${prefix}${want}.md`.toLowerCase());
  return hit ? hit.path.slice(prefix.length) : null;
}
