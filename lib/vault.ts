import "server-only";
import matter from "gray-matter";
import { config, paths } from "./config";
import { addDays, monthIndex, objectiveKey, parseISO, todayISO, toISO } from "./dates";
import { cell, parseTables, plain } from "./markdown";
import { listDir, readFile, updateFile } from "./store";

// ---------------- Weekly objectives ----------------
export type Objective = { line: number; text: string; done: boolean; missed: boolean };
/** A plan day marked as missed: its text (after the bold date) starts with ❌. */
export const isMissed = (text: string) => /^\s*(\*\*[^*]+\*\*:?\s*)?❌/u.test(text);
export type Week = { title: string; start?: string; end?: string; items: Objective[] };

/** Parse "## Week N (Dec 13 – Dec 19): ..." sections and their checkboxes. */
export async function getWeeks(): Promise<Week[]> {
  const md = (await readFile(paths.weeklyObjectives)) ?? "";
  const lines = md.split(/\r?\n/);
  const weeks: Week[] = [];
  const year = Number(todayISO().slice(0, 4));
  let cur: Week | null = null;
  lines.forEach((l, idx) => {
    const h = l.match(/^##\s+(Week.*)$/);
    if (h) {
      cur = { title: h[1].trim(), items: [] };
      const r = h[1].match(/\((\w{3})\w*\s+(\d{1,2})\s*[–-]\s*(?:(\w{3})\w*\s+)?(\d{1,2})\)/);
      if (r) {
        const m1 = monthIndex(r[1]);
        const m2 = r[3] ? monthIndex(r[3]) : m1;
        // Weeks in December belong to this year; a range that wraps into Jan rolls the year.
        let y1 = year;
        const thisMonth = Number(todayISO().slice(5, 7)) - 1;
        if (thisMonth === 0 && m1 === 11) y1 = year - 1;
        if (thisMonth === 11 && m1 === 0) y1 = year + 1;
        const y2 = m2 < m1 ? y1 + 1 : y1;
        cur.start = toISO(new Date(Date.UTC(y1, m1, Number(r[2]))));
        cur.end = toISO(new Date(Date.UTC(y2, m2, Number(r[4]))));
      }
      weeks.push(cur);
      return;
    }
    if (/^##\s/.test(l)) cur = null;
    const c = l.match(/^\s*-\s+\[([ xX])\]\s+(.*)$/);
    if (c && cur) (cur as Week).items.push({ line: idx, text: c[2], done: c[1] !== " ", missed: isMissed(c[2]) });
  });
  return weeks;
}

export function currentWeek(weeks: Week[], iso = todayISO()): Week | undefined {
  return weeks.find((w) => w.start && w.end && w.start <= iso && iso <= w.end);
}

/** The objective whose text starts with "**Fri Dec 11" for the given date. */
export function objectiveFor(weeks: Week[], iso: string): Objective | undefined {
  const key = objectiveKey(iso);
  for (const w of weeks) for (const o of w.items) if (plain(o.text).startsWith(key) && !/\d/.test(plain(o.text).charAt(key.length))) return o;
  return undefined;
}

export async function toggleObjective(line: number, text: string) {
  await updateFile(
    paths.weeklyObjectives,
    (cur) => {
      if (!cur) throw new Error("Weekly-Objectives.md not found");
      const eol = cur.includes("\r\n") ? "\r\n" : "\n";
      const lines = cur.split(/\r?\n/);
      const l = lines[line];
      if (!l || !l.includes(text)) throw new Error("Objectives changed since page load; refresh and retry.");
      lines[line] = /\[\s\]/.test(l) ? l.replace("[ ]", "[x]") : l.replace(/\[[xX]\]/, "[ ]");
      return lines.join(eol);
    },
    "toggle weekly objective",
  );
}

// ---------------- Study ledger (hours) ----------------
export type LedgerRow = { date: string; hours: number; focus: string; built: string; mood: string };

const LEDGER_HEADER = `---
type: study-ledger
---

# Study Ledger

> One row per check-in, written by the dashboard. Safe to edit in Obsidian; keep the table format.

| Date | Hours | Focus | Built / Learned | Mood |
| :--- | ---: | :--- | :--- | :---: |`;

export async function getLedger(): Promise<LedgerRow[]> {
  const md = await readFile(paths.ledger);
  if (!md) return [];
  const t = parseTables(md).find((t) => t.headers[0]?.toLowerCase() === "date");
  return (t?.rows ?? [])
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[0]))
    .map((r) => ({ date: r[0], hours: Number(r[1]) || 0, focus: r[2] ?? "", built: r[3] ?? "", mood: r[4] ?? "" }));
}

export function ledgerStats(rows: LedgerRow[], today = todayISO()) {
  const byDay = new Map<string, number>();
  for (const r of rows) byDay.set(r.date, (byDay.get(r.date) ?? 0) + r.hours);
  const total = [...byDay.values()].reduce((a, b) => a + b, 0);
  // Streak: consecutive days with hours > 0, ending today (or yesterday if today not logged yet).
  let streak = 0;
  let d = (byDay.get(today) ?? 0) > 0 ? today : addDays(today, -1);
  while ((byDay.get(d) ?? 0) > 0) {
    streak++;
    d = addDays(d, -1);
  }
  // Week = Sunday..Saturday containing today (matches the vault's Sunday start).
  const dow = parseISO(today).getUTCDay();
  const weekStart = addDays(today, -dow);
  let week = 0;
  for (let i = 0; i < 7; i++) week += byDay.get(addDays(weekStart, i)) ?? 0;
  return { byDay, total, streak, week, weekStart, days: [...byDay.values()].filter((h) => h > 0).length };
}

export async function addCheckin(row: LedgerRow) {
  const line = `| ${row.date} | ${row.hours} | ${cell(row.focus)} | ${cell(row.built)} | ${cell(row.mood)} |`;
  await updateFile(
    paths.ledger,
    (cur) => {
      const base = cur ?? LEDGER_HEADER;
      const lines = base.replace(/\s*$/, "").split("\n");
      let last = -1;
      lines.forEach((l, i) => l.trim().startsWith("|") && (last = i));
      if (last === -1) return `${base.replace(/\s*$/, "")}\n\n${LEDGER_HEADER.split("\n").slice(-2).join("\n")}\n${line}\n`;
      lines.splice(last + 1, 0, line);
      return lines.join("\n") + "\n";
    },
    `check-in ${row.date} (${row.hours}h)`,
  );
}

// ---------------- Daily log ----------------
export async function findDailyLog(iso: string): Promise<string | null> {
  const files = await listDir(paths.dailyLogs);
  const hit = files.filter((f) => f.type === "file" && f.name.startsWith(iso) && f.name.endsWith(".md")).sort((a, b) => a.name.localeCompare(b.name))[0];
  return hit?.path ?? null;
}

export async function appendDailyLog(iso: string, section: string, hours: number) {
  const existing = await findDailyLog(iso);
  const p = existing ?? `${paths.dailyLogs}/${iso} - Daily Session.md`;
  await updateFile(
    p,
    (cur) => {
      let base =
        cur ??
        `---\ntype: daily-session\ndate: ${iso}\ntarget-hours: ${config.dailyTargetHours}\nactual-hours: 0\n---\n\n# ${iso} — Daily Engineering Session\n`;
      if (hours > 0) {
        base = base.replace(/^(actual-hours:\s*)([\d.]+)\s*$/m, (_m, k, v) => `${k}${Math.round((Number(v) + hours) * 100) / 100}`);
      }
      return `${base.replace(/\s*$/, "")}\n\n${section}\n`;
    },
    `daily log ${iso}`,
  );
  return p;
}

// ---------------- Wins log (resume material) ----------------
export type Win = { date: string; win: string; category: string; evidence: string; isPublic: boolean };

const WINS_HEADER = `---
type: wins-log
---

# Wins Log — Resume & Portfolio Material

> Every resume-worthy result, captured the day it happens. Rows marked Public = yes show on the portfolio page.
> Write wins as impact: what you built, how you proved it (tests, numbers), and the link.

| Date | Win | Category | Evidence | Public |
| :--- | :--- | :--- | :--- | :---: |`;

export async function getWins(): Promise<Win[]> {
  const md = await readFile(paths.wins);
  if (!md) return [];
  const t = parseTables(md).find((t) => t.headers[0]?.toLowerCase() === "date");
  return (t?.rows ?? [])
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[0]))
    .map((r) => ({ date: r[0], win: r[1] ?? "", category: r[2] ?? "", evidence: r[3] ?? "", isPublic: /^(yes|y|✅|true)$/i.test(r[4] ?? "") }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function addWin(w: Win) {
  const line = `| ${w.date} | ${cell(w.win)} | ${cell(w.category)} | ${cell(w.evidence)} | ${w.isPublic ? "yes" : "no"} |`;
  await updateFile(
    paths.wins,
    (cur) => {
      const base = cur ?? WINS_HEADER;
      const lines = base.replace(/\s*$/, "").split("\n");
      let last = -1;
      lines.forEach((l, i) => l.trim().startsWith("|") && (last = i));
      if (last === -1) return `${base.replace(/\s*$/, "")}\n\n${WINS_HEADER.split("\n").slice(-2).join("\n")}\n${line}\n`;
      lines.splice(last + 1, 0, line);
      return lines.join("\n") + "\n";
    },
    `win: ${w.win.slice(0, 50)}`,
  );
}

// ---------------- Generic folder of front-matter notes ----------------
export type Doc<T = Record<string, unknown>> = { path: string; name: string; data: T; body: string };

export async function readDocs<T = Record<string, unknown>>(dir: string, limit = 200): Promise<Doc<T>[]> {
  const files = (await listDir(dir))
    .filter((f) => f.type === "file" && f.name.endsWith(".md"))
    .sort((a, b) => b.name.localeCompare(a.name))
    .slice(0, limit);
  const docs = await Promise.all(
    files.map(async (f) => {
      const raw = (await readFile(f.path)) ?? "";
      let data: Record<string, unknown> = {};
      let body = raw;
      try {
        const m = matter(raw);
        data = m.data;
        body = m.content;
      } catch {}
      // gray-matter parses YAML dates into Date objects; normalise to strings.
      for (const [k, v] of Object.entries(data)) if (v instanceof Date) data[k] = toISO(v);
      return { path: f.path, name: f.name.replace(/\.md$/, ""), data: data as T, body };
    }),
  );
  return docs;
}

export function frontmatter(data: Record<string, unknown>): string {
  const y = Object.entries(data)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => {
      if (Array.isArray(v)) return `${k}: [${v.map((x) => JSON.stringify(String(x))).join(", ")}]`;
      if (typeof v === "number" || typeof v === "boolean") return `${k}: ${v}`;
      return `${k}: ${JSON.stringify(String(v))}`;
    })
    .join("\n");
  return `---\n${y}\n---\n`;
}

// ---------------- Daily discussion topic ----------------
export type DailyTopic = { date: string; title: string; body: string };

/** Sections "## 2026-12-12 · Title" (or "## 2026-12-12 - Title") in 00-Dashboard/Daily-Topics.md. */
export async function getDailyTopics(): Promise<DailyTopic[]> {
  const md = (await readFile(paths.dailyTopics)) ?? "";
  const out: DailyTopic[] = [];
  const re = /^##\s+(\d{4}-\d{2}-\d{2})\s*[·:\-–—|]\s*(.+)$/gm;
  const hits = [...md.matchAll(re)];
  hits.forEach((h, i) => {
    const start = (h.index ?? 0) + h[0].length;
    const end = i + 1 < hits.length ? hits[i + 1].index ?? md.length : md.length;
    const body = md.slice(start, end).replace(/\n##?\s[\s\S]*$/, "").trim();
    out.push({ date: h[1], title: h[2].trim(), body });
  });
  return out;
}

export const dailyTopicSlug = (date: string) => `${date}-daily-topic`;

// ---------------- Focus timer auto-log: one ledger row + one daily-log section per day ----------------
const FOCUS_LABEL = "Focus sessions (auto)";

/** Adds hours to today's single auto-logged ledger row (creates it on first break). Manual check-in rows are untouched. */
export async function mergeFocusLog(date: string, hours: number, hm: string) {
  await updateFile(paths.ledger, (cur) => {
    const base = cur ?? LEDGER_HEADER;
    const eol = base.includes("\r\n") ? "\r\n" : "\n";
    const lines = base.replace(/\s*$/, "").split(/\r?\n/);
    const i = lines.findIndex((l) => l.startsWith(`| ${date} |`) && l.includes(FOCUS_LABEL));
    if (i >= 0) {
      const c = lines[i].split("|").map((x) => x.trim());
      const total = Math.round((Number(c[2]) + hours) * 100) / 100;
      const n = Number(c[4]?.match(/(\d+) session/)?.[1] ?? 1) + 1;
      lines[i] = `| ${date} | ${total} | ${FOCUS_LABEL} | ${n} sessions, last at ${hm} | ${c[5] ?? ""} |`;
    } else {
      const row = `| ${date} | ${hours} | ${FOCUS_LABEL} | 1 session, at ${hm} |  |`;
      let last = -1;
      lines.forEach((l, k) => l.trim().startsWith("|") && (last = k));
      if (last === -1) return `${base.replace(/\s*$/, "")}${eol}${eol}${LEDGER_HEADER.split("\n").slice(-2).join(eol)}${eol}${row}${eol}`;
      lines.splice(last + 1, 0, row);
    }
    return lines.join(eol) + eol;
  }, `focus ${date} +${hours}h`);

  const existing = await findDailyLog(date);
  const p = existing ?? `${paths.dailyLogs}/${date} - Daily Session.md`;
  await updateFile(p, (cur) => {
    let base = cur ?? `---\ntype: daily-session\ndate: ${date}\ntarget-hours: ${config.dailyTargetHours}\nactual-hours: 0\n---\n\n# ${date} — Daily Engineering Session\n`;
    base = base.replace(/^(actual-hours:\s*)([\d.]+)\s*$/m, (_m, k, v) => `${k}${Math.round((Number(v) + hours) * 100) / 100}`);
    const eol = base.includes("\r\n") ? "\r\n" : "\n";
    const head = `## ${FOCUS_LABEL}`;
    if (!base.includes(head)) return `${base.replace(/\s*$/, "")}${eol}${eol}${head}${eol}- **Total:** ${hours}h${eol}- ${hm} · +${hours}h${eol}`;
    const lines = base.split(/\r?\n/);
    const h = lines.indexOf(head);
    let end = h + 1;
    while (end < lines.length && !/^#{1,2}\s/.test(lines[end])) end++;
    while (end > h + 1 && !lines[end - 1].trim()) end--;
    const t = lines.findIndex((l, k) => k > h && k < end && l.startsWith("- **Total:**"));
    if (t >= 0) { const prev = Number(lines[t].match(/([\d.]+)h/)?.[1] ?? 0); lines[t] = `- **Total:** ${Math.round((prev + hours) * 100) / 100}h`; }
    lines.splice(end, 0, `- ${hm} · +${hours}h`);
    return lines.join(eol);
  }, `daily log ${date} focus`);
}
