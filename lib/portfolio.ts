import "server-only";
import matter from "gray-matter";
import { paths } from "./config";
import { readFile } from "./store";
import { getLedger, getWins, ledgerStats, readDocs } from "./vault";

export async function getProjects() {
  const docs = await readDocs<Project>(`${paths.portfolio}/Projects`, 100);
  return Promise.all(docs.map(async (d) => {
    const raw = (await readFile(d.path)) ?? "";
    const ms = milestones(raw);
    return { ...d, milestones: ms, progress: ms.length ? ms.filter((m) => m.done).length / ms.length : 0 };
  })).then((ps) => ps.sort((a, b) => Number(!!b.data.flagship) - Number(!!a.data.flagship)));
}

export type Profile = { name?: string; headline?: string; location?: string; github?: string; linkedin?: string; x?: string; email?: string; published?: boolean };
export type Project = { title?: string; summary?: string; status?: string; stack?: string[]; repo?: string; demo?: string; public?: boolean; started?: string; flagship?: boolean; suggested_by?: string; target?: string };
export type Milestone = { line: number; label: string; text: string; done: boolean; raw: string };

/** Checkbox lines under "## Milestones" (stops at the next "## " heading). Line numbers are relative to the full file. */
export function milestones(raw: string): Milestone[] {
  const lines = raw.split(/\r?\n/);
  const out: Milestone[] = [];
  let inSec = false;
  lines.forEach((l, i) => {
    if (/^##\s+/.test(l)) { inSec = /^##\s+milestones/i.test(l); return; }
    if (!inSec) return;
    const m = l.match(/^\s*-\s+\[([ xX])\]\s+(?:\*\*([^*]+?):?\*\*:?\s*)?(.*)$/);
    if (m) out.push({ line: i, label: (m[2] ?? "").replace(/:$/, ""), text: m[3], done: m[1] !== " ", raw: l });
  });
  return out;
}

export async function getPortfolio() {
  const [profileRaw, projects, wins, ledger] = await Promise.all([
    readFile(`${paths.portfolio}/Profile.md`),
    getProjects(),
    getWins(),
    getLedger(),
  ]);
  const profile = profileRaw ? matter(profileRaw) : null;
  return {
    profile: (profile?.data ?? {}) as Profile,
    about: profile?.content ?? "",
    projects,
    wins,
    stats: ledgerStats(ledger),
  };
}
