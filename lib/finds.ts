import "server-only";
import { listDir } from "./store";
import { readDocs } from "./vault";

/** Saved finds (reels, videos, posts, PDFs): "16-Resources/Finds/*.md", front matter type: find. PDFs in 16-Resources form the library shelf. */
export const RES_DIR = "16-Resources";
export const FINDS_DIR = `${RES_DIR}/Finds`;
export const FIND_STATUSES = ["inbox", "this-week", "later", "done", "dropped"] as const;
export type Find = { path: string; title: string; url: string; source: string; area: string; status: (typeof FIND_STATUSES)[number]; created: string; note: string };

export function sourceOf(url: string): string {
  const u = url.toLowerCase();
  if (/instagram\.com/.test(u)) return "instagram";
  if (/youtu\.?be/.test(u)) return "youtube";
  if (/linkedin\.com/.test(u)) return "linkedin";
  if (/(x|twitter)\.com/.test(u)) return "x";
  if (/\.pdf($|\?)/.test(u)) return "pdf";
  if (/github\.com/.test(u)) return "github";
  return u ? "web" : "note";
}

export async function getFinds(): Promise<Find[]> {
  const docs = await readDocs<Record<string, unknown>>(FINDS_DIR, 300);
  return docs.filter((d) => d.data.type === "find").map((d) => {
    const st = String(d.data.status ?? "inbox");
    return {
      path: d.path, title: d.body.match(/^\s*#\s+(.*)$/m)?.[1] ?? d.name, url: String(d.data.url ?? ""), source: String(d.data.source ?? "web"),
      area: String(d.data.area ?? ""), status: ((FIND_STATUSES as readonly string[]).includes(st) ? st : "inbox") as Find["status"],
      created: String(d.data.created ?? d.name.slice(0, 10)), note: d.body.replace(/^\s*#\s+.*\n?/, "").trim().slice(0, 400),
    };
  });
}

export async function getLibrary(): Promise<{ name: string; path: string }[]> {
  const files = await listDir(RES_DIR);
  return files.filter((f) => f.type === "file" && /\.pdf$/i.test(f.name)).map((f) => ({ name: f.name.replace(/\.pdf$/i, ""), path: f.path }));
}
