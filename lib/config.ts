// Central configuration, read from environment variables (see .env.example).
export const config = {
  /** "owner/name" of the GitHub repo that holds the Obsidian vault. */
  vaultRepo: process.env.VAULT_REPO ?? "",
  vaultBranch: process.env.VAULT_BRANCH ?? "main",
  /** Folder inside the repo that holds the journey (the vault's "AI Engineering Journey" folder). */
  vaultRoot: (process.env.VAULT_ROOT ?? "AI Engineering Journey").replace(/^\/+|\/+$/g, ""),
  githubToken: process.env.GITHUB_TOKEN ?? "",
  /** For local development without GitHub: absolute path to a vault folder on disk. */
  localVaultDir: process.env.LOCAL_VAULT_DIR ?? "",
  timeZone: process.env.APP_TZ ?? "Asia/Kolkata",
  ownerName: process.env.OWNER_NAME ?? "Sachin",
  dailyTargetHours: Number(process.env.DAILY_TARGET_HOURS ?? 3),
  sessionSecret: process.env.SESSION_SECRET ?? "",
  dashboardPassword: process.env.DASHBOARD_PASSWORD ?? "",
  githubClientId: process.env.GITHUB_CLIENT_ID ?? "",
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
  allowedGithubLogin: (process.env.ALLOWED_GITHUB_LOGIN ?? "").toLowerCase(),
  calendarToken: process.env.CALENDAR_TOKEN ?? "",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  googleRefreshToken: process.env.GOOGLE_REFRESH_TOKEN ?? "",
  googleCalendarId: process.env.GOOGLE_CALENDAR_ID ?? "primary",
  goal: process.env.TARGET_GOAL ?? "AI/ML Engineer · 50–70 LPA",
};

/** Vault folders the dashboard writes to (relative to vaultRoot). Created on first write. */
export const paths = {
  weeklyObjectives: "00-Dashboard/Weekly-Objectives.md",
  learningProgress: "00-Dashboard/Learning-Progress.md",
  skillsMatrix: "00-Dashboard/Skills-Matrix.md",
  interviewReadiness: "00-Dashboard/Interview-Readiness.md",
  ledger: "00-Dashboard/Study-Ledger.md",
  /** Daily discussion topics: sections "## YYYY-MM-DD · Title" with Markdown body (written by the mentor). */
  dailyTopics: "00-Dashboard/Daily-Topics.md",
  wins: "07 Career/Wins-Log.md",
  dailyLogs: "13-Daily-Logs",
  inbox: "00 Inbox",
  events: "18-Events",
  discussions: "19-Discussions",
  portfolio: "20-Portfolio",
  /** Future Jarvis agents drop drafts here (one .md per item, front matter status: pending|approved|rejected). */
  agentQueue: "21-Agents/Queue",
};
