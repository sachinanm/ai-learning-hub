# AI Learning Hub

A private daily dashboard for an AI-engineering learning journey, with a public portfolio page.
Next.js (App Router) on Vercel. **All data lives as Markdown in a GitHub repo that is also an Obsidian vault**, so the dashboard and Obsidian edit the same notes and every change is a git commit.

## Pages

| Page | What it does | Vault files |
| --- | --- | --- |
| **Today** | Hero with week/phase, today's mission, check-in form, level + badges, heatmap, month calendar | `00-Dashboard/Weekly-Objectives.md`, `00-Dashboard/Study-Ledger.md`, `13-Daily-Logs/` |
| **Capture** | Quick notes, ideas, questions, resources, post drafts | `00 Inbox/` |
| **Progress** | Roadmap phases, curriculum areas, skills matrix, interview readiness | `01-Master-Roadmap/Unified-Curriculum.md`, `00-Dashboard/*` |
| **Events** | Month calendar, events, `.ics` feed for Google Calendar / Outlook | `18-Events/` |
| **Discuss** | Threads per question/topic with replies | `19-Discussions/` |
| **Wins** | Resume-worthy wins + portfolio projects | `07 Career/Wins-Log.md`, `20-Portfolio/` |
| **Jarvis** | Approval queue for future agents (job search, outreach, posts) | `21-Agents/Queue/` |
| **Vault** | Read any note, resolves `[[wikilinks]]` | whole journey folder |
| **/portfolio** (public) | Profile, public projects, public wins, practice stats | `20-Portfolio/Profile.md` (`published: true` to show) |

## Setup

1. **Vault repo**: push the Obsidian vault to a private GitHub repo and install the *Obsidian Git* community plugin (auto pull/push every few minutes).
2. **Token**: GitHub → Settings → Developer settings → Fine-grained tokens → only the vault repo → *Contents: Read and write*.
3. **Vercel**: import this repo, add the env vars from `.env.example` (`VAULT_REPO`, `GITHUB_TOKEN`, `SESSION_SECRET`, `DASHBOARD_PASSWORD`, `CALENDAR_TOKEN`), deploy.

Local dev: `cp .env.example .env.local`, set `LOCAL_VAULT_DIR` to a vault folder, `npm i && npm run dev`.

## Agent contract (Jarvis)

Any agent can propose work by committing a Markdown file to `21-Agents/Queue/`:

```md
---
agent: Content Agent
kind: linkedin-post
title: "Day 6: TTL caches & clocks"
target: linkedin
created: 2026-12-11 21:30
status: pending
---
Draft body…
```

The dashboard sets `status: approved | rejected`; executors act only on `approved` items.

## Security

- Every private page and server action checks a signed, HTTP-only session cookie (`proxy.ts` + `requireAuth()`).
- The GitHub token is server-side only and should be scoped to the single vault repo.
- Public routes: `/portfolio`, `/login`, `/api/calendar?token=…`.
