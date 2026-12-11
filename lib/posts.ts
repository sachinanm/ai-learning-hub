import "server-only";
import { readDocs } from "./vault";

/** Social posts live next to the existing ones: "09 Build in Public/YYYY-MM-DD - Platform - Title.md", front matter type: social-post. */
export const POSTS_DIR = "09 Build in Public";
export const STATUSES = ["idea", "draft", "ready", "posted"] as const;
export type PostStatus = (typeof STATUSES)[number];
export type Post = { path: string; title: string; platform: string; status: PostStatus; date: string; link: string; text: string };

export async function getPosts(): Promise<Post[]> {
  const docs = await readDocs<Record<string, unknown>>(POSTS_DIR, 300);
  return docs
    .filter((d) => String(d.data.type ?? "") === "social-post")
    .map((d) => {
      const st = String(d.data.status ?? "draft").toLowerCase();
      const body = d.body.replace(/^\s*#\s+.*\n?/, "").trim();
      return {
        path: d.path,
        title: d.body.match(/^\s*#\s+(.*)$/m)?.[1]?.replace(/^Post:\s*/i, "") ?? d.name,
        platform: String(d.data.platform ?? "LinkedIn"),
        status: (STATUSES as readonly string[]).includes(st) ? (st as PostStatus) : "draft",
        date: String(d.data["post-date"] ?? d.name.slice(0, 10)),
        link: String(d.data.link ?? ""),
        text: body,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
