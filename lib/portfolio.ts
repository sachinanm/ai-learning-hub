import "server-only";
import matter from "gray-matter";
import { paths } from "./config";
import { readFile } from "./store";
import { getLedger, getWins, ledgerStats, readDocs } from "./vault";

export type Profile = { name?: string; headline?: string; location?: string; github?: string; linkedin?: string; x?: string; email?: string; published?: boolean };
export type Project = { title?: string; summary?: string; status?: string; stack?: string[]; repo?: string; demo?: string; public?: boolean; started?: string };

export async function getPortfolio() {
  const [profileRaw, projects, wins, ledger] = await Promise.all([
    readFile(`${paths.portfolio}/Profile.md`),
    readDocs<Project>(`${paths.portfolio}/Projects`, 100),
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
