import { marked } from "marked";

/** Render vault Markdown to HTML. Obsidian [[wikilinks]] become links into the vault browser. */
export function renderMarkdown(md: string, linkBase = "/vault?find="): string {
  const withLinks = md.replace(/!?\[\[([^\]|#]+)(#[^\]|]*)?(\|([^\]]+))?\]\]/g, (_m, target: string, _h, _p, alias?: string) => {
    const label = alias ?? target;
    return `[${label.replace(/[[\]]/g, "")}](${linkBase}${encodeURIComponent(target.trim())})`;
  });
  return marked.parse(withLinks, { async: false, gfm: true }) as string;
}

/** Strip YAML front matter. */
export function stripFrontmatter(md: string): string {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

export type Table = { headers: string[]; rows: string[][] };

/** Parse every GFM table in a Markdown document. */
export function parseTables(md: string): Table[] {
  const lines = md.split(/\r?\n/);
  const tables: Table[] = [];
  const split = (l: string) =>
    l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].trim().startsWith("|") && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const headers = split(lines[i]);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().startsWith("|")) {
        rows.push(split(lines[j]));
        j++;
      }
      tables.push({ headers, rows });
      i = j;
    }
  }
  return tables;
}

/** Strip simple inline Markdown (bold, code, links) for plain display. */
export function plain(s: string): string {
  return s
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[\[([^\]|]+)(\|([^\]]+))?\]\]/g, (_m, a, _b, c) => c ?? a)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
}

/** Escape a value for a Markdown table cell. */
export function cell(s: string): string {
  return String(s ?? "").replace(/\r?\n+/g, " ").replace(/\|/g, "\\|").trim();
}
