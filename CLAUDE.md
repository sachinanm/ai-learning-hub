# CLAUDE.md — Questline (repo: ai-learning-hub)

Guidance for Claude (and any coding agent) working in this repo. Read this first.

## What this is

Sachin's private daily dashboard for an AI-engineering learning journey, plus a public portfolio page.
Goal of the journey: master Python, AI/ML, LLM engineering and system design (HLD/LLD) and land a senior AI/ML engineering role.
The dashboard exists to make daily practice visible, keep notes/ideas/discussions in one place, and turn daily work into resume material automatically.

Mentoring style used across the project: the mentor explains the *why* and the architecture; Sachin writes the learning code himself (in the separate `ai-engineer-journey` repo). This dashboard repo is product code and can be built by agents.

## Stack

- Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript, plain CSS (`app/globals.css`, light + dark).
- **Next 16 differences:** middleware is now `proxy.ts` (exported `proxy` function). `params`/`searchParams` are Promises. Check `node_modules/next/dist/docs/` before using an API you are unsure about.
- Deployed on Vercel (Hobby). Every push to `main` deploys.
- Dependencies are deliberately few: `marked`, `gray-matter`, `server-only`. No database.

## Core decision: the Obsidian vault is the database

Decided 2026-12-11 (Sachin chose "Markdown in GitHub, synced to Obsidian" over Supabase or read-only).

- All data is Markdown in a **separate private GitHub repo containing the Obsidian vault**. The Obsidian Git plugin on Sachin's PC pulls/pushes it.
- The app reads/writes via the GitHub Contents API (`lib/store.ts`); every write is a commit prefixed `dashboard:`.
- Paths are relative to `VAULT_ROOT` (default `AI Engineering Journey`). All locations are in `lib/config.ts → paths`.
- Never rewrite a user note wholesale. Append sections, append table rows, or change one line (see `updateFile` callers). Preserve existing line endings and front matter.
- Writes retry on 409/422 to survive concurrent Obsidian pushes.
- Local dev: set `LOCAL_VAULT_DIR` (overrides GitHub when set; never set in production).

### Vault file contract

| Data | Path | Format |
| --- | --- | --- |
| Weekly plan | `00-Dashboard/Weekly-Objectives.md` | `## Week N (Dec 13 – Dec 19)` headings, `- [ ] **Fri Dec 11 (Day 6):** …` checkboxes |
| Hours ledger | `00-Dashboard/Study-Ledger.md` | table `Date \| Hours \| Focus \| Built / Learned \| Mood` |
| Daily log | `13-Daily-Logs/YYYY-MM-DD - *.md` | check-ins appended as `## Dashboard check-in (HH:MM)`; `actual-hours` front matter incremented |
| Roadmap | `01-Master-Roadmap/Deep Analysis & Corrected Path (2026-12-11).md` (24-week plan, starts 2026-12-12; override with `ROADMAP_FILE` / `ROADMAP_START`; falls back to `Unified-Curriculum.md`) | Phase table `Phase \| Weeks \| …` plus optional Jarvis table |
| Game map (Roadmap page) | `01-Master-Roadmap/Game-Map.md` (override `GAME_MAP_FILE`) | front matter `start-date`; `## Level N · Name · Weeks A-B`; lines `emoji:`, `goal:`, `quest: Name — done-when` (many), `boss: Name — done-when`, `badge:`; skills `- [ ] ★ Name [Area]: meaning` (★ = learn first; Area from `lib/gamemap.ts → AREAS`; optional `| ex: exercise` and `| link: https://…` at the end, else a default learn link per area). Dashboard ticks one line at a time |
| Tech stack (Skills page orbit) | `01-Master-Roadmap/Tech-Stack.md` (override `TECH_STACK_FILE`) | ` `00-Dashboard/Learning-Progress.md`, `Skills-Matrix.md`, `Interview-Readiness.md` | GFM tables, parsed read-only |
| Inbox | `00 Inbox/YYYY-MM-DD HHMM - Title.md` | front matter `type: inbox`, `kind: note\|idea\|question\|resource\|post` |
| Events | `18-Events/YYYY-MM-DD - Title.md` | front matter `title, date, time, duration, kind, link` |
| Discussions | `19-Discussions/<date>-<slug>.md` | replies appended as `### YYYY-MM-DD HH:MM · Author` |
| Wins (resume) | `07 Career/Wins-Log.md` | table `Date \| Win \| Category \| Evidence \| Public` |
| Portfolio | `20-Portfolio/Profile.md` (`published: true` to show), `20-Portfolio/Projects/*.md` (`public: true`) |
| Win candidates (mentor-flagged) | `07 Career/Win-Candidates.md` | lines `- [ ] YYYY-MM-DD \| Win \| Category \| Evidence`; `/wins` logs with one tap and ticks the line |
| Posts | `09 Build in Public/YYYY-MM-DD - Platform - Title.md` | front matter `type: social-post, platform: LinkedIn\|X\|Both, status: idea\|draft\|ready\|posted, post-date, link`; app never posts |
| Certifications | `07 Career/Certification Roadmap (2026-12-11).md` | table rows `\| [ ] \| When \| Cert \| Cost \| Why \|` (When `Skip` hidden, `Optional` = optional) |
| DSA tracker | `00-Dashboard/DSA-Tracker.md` | lines `- Pattern: n/total` |
| Saved finds | `16-Resources/Finds/YYYY-MM-DD HHMM - Title.md` (+ PDFs in `16-Resources/` as library shelf) | front matter `type: find, source, url, area, status: inbox\|this-week\|later\|done\|dropped, created` |
| Agent queue | `21-Agents/Queue/*.md` | front matter `agent, kind, title, target, created, status: pending\|approved\|rejected` |

## Pages

`/welcome` public landing page (signed-out visitors to `/` are sent here) · `/` Today (hero with week/phase, today's mission, check-in, level + badges, heatmap, month calendar) · `/capture` · `/progress` (gamified level map) · `/skills` (tech-stack wall + skills by area, dock-style magnify) · `/events` (+ `/api/calendar?token=` .ics feed) · `/discuss` · `/projects` (flagship mission cards with instant milestone tracks + quest board from Game-Map) · `/practice` (DSA board + cert medals) · `/wins` (tap-to-log) · `/posts` (LinkedIn/X pipeline) · `/finds` (saved reels/videos/PDFs triage + library shelf) · `/jarvis` (agent approval queue) · `/vault` (note reader, resolves `[[wikilinks]]`) · `/portfolio` (public).

## Auth and security

- Single owner. Password sign-in (`DASHBOARD_PASSWORD`) and optional GitHub OAuth restricted to `ALLOWED_GITHUB_LOGIN`.
- Session = HMAC-signed HTTP-only cookie (`lib/session.ts`, Web Crypto). `proxy.ts` guards everything except `/login`, `/api/auth/*`, `/portfolio`, `/api/calendar`.
- **Every server action calls `requireAuth()`** (defence in depth). Keep doing this for new actions.
- `GITHUB_TOKEN` is a fine-grained PAT scoped to the vault repo only, server-side only.
- User-supplied URLs are stored only if `http(s)://`.
- The public portfolio must only show items explicitly marked public.

## Future: multi-user

Sachin may later offer this dashboard to other learners. Keep copy on `/welcome` generic (no personal data), keep per-user data in the vault, and avoid hard-coding Sachin-specific values outside `config`/env.

## Jarvis: the future multi-agent system (planned, not built)

Sachin wants a "personal Jarvis": agents that work for him with the dashboard as the control room.

| Agent | Job |
| --- | --- |
| Job Scout | Find AI/ML roles matching profile and target band, score fit, shortlist |
| Outreach Writer | Draft tailored emails / referral requests |
| Mail Sender | Send only approved drafts; log to Events/Wins |
| Content Agent | Turn daily check-ins into LinkedIn / X post drafts |

Design rules already agreed:
1. Agents never act outward directly. They write a draft to `21-Agents/Queue/` with `status: pending`.
2. Sachin approves/rejects on `/jarvis`. Executors act only on `status: approved`, then write the result back (sent time, link).
3. Agents run outside this app (e.g. scheduled jobs / Claude agents) and talk to the system only through the vault repo, so the vault stays the single source of truth.
4. Next steps when we build it: mentor chat inside Discuss threads (Claude API, key in env), Content Agent first (lowest risk), then Job Scout.

## Conventions

- Server Components by default; client components only for interactivity (`LoginForm`, `Nav`).
- Dates: all "today" logic uses `APP_TZ` (default `Asia/Kolkata`) via `lib/dates.ts`. Weeks start Sunday (matches the vault).
- Keep pages fast: one GitHub call per file; avoid recursive tree walks except `findNote`.
- Before finishing a change: `npx tsc --noEmit` and `npm run build`.

## Setup & deployment (done 2026-12-11)

Full step-by-step record: **`docs/SETUP-LOG.md`**. Keep appending to it whenever setup changes (never write secret values).

- Live: https://ai-learning-hub-neon-alpha.vercel.app · Vercel Hobby · auto-deploys from `main`.
- Repos: `sachinanm/ai-learning-hub` (app, private), `sachinanm/ai-learning-vault` (vault/data, private; repo root = `AI-Engineering-Vault/`).
- Token: fine-grained PAT, only `ai-learning-vault`, Contents read/write, 1-year expiry (renew → update Vercel → redeploy).
- PC sync: `sync.ps1` in the vault folder, Task Scheduler task `VaultSync` every 5 min.
- Diagnostics: `GET /api/health` (public; settings present + GitHub status codes only).
- Lesson learned: Vercel env var changes need a **redeploy**; missing `SESSION_SECRET` breaks sign-in.

## Environment

See `.env.example`. Required in production: `VAULT_REPO`, `GITHUB_TOKEN`, `SESSION_SECRET`, `DASHBOARD_PASSWORD`. Optional: `CALENDAR_TOKEN`, GitHub OAuth vars, `TARGET_GOAL`, `DAILY_TARGET_HOURS`, `OWNER_NAME`.

## Related

- Obsidian vault (data): private repo, journey folder `AI Engineering Journey/` (source of truth: `00-Dashboard/Master-Dashboard.md`, `01-Master-Roadmap/Unified-Curriculum.md`). The vault has its own CLAUDE.md for the learning plan.
- Learning code: `sachinanm/ai-engineer-journey` (uv, Python 3.13, pytest, ruff).
