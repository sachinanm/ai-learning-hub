# Setup log — how AI Learning Hub was built and deployed

Every step taken to get the dashboard live, in order, so it can be repeated or repaired.
**No secret values are recorded here.** Secrets live only in Vercel environment variables.

Live site: https://ai-learning-hub-neon-alpha.vercel.app (public portfolio: `/portfolio`)

---

## 2026-12-11 — Day 0

### 1. Design decision
- Goal: one daily dashboard for tracking, notes, ideas, discussion, events, portfolio; later the control room for "Jarvis" agents.
- Options: (a) Markdown in GitHub synced with Obsidian, (b) separate database (Supabase), (c) read-only view of the vault.
- **Chosen: (a).** One source of truth with the Obsidian vault, free, and git history doubles as proof of consistency.
- Hosting: **Vercel** (built by the Next.js team, free Hobby plan, auto-deploy on push). Alternatives considered: Netlify, Cloudflare Pages.

### 2. Built the app (Next.js 16)
- Pages: Today, Capture, Progress, Events (+ .ics feed), Discuss, Wins, Jarvis, Vault, public Portfolio.
- Engagement: hero with week/phase and a daily progress ring, levels + badges, 17-week heatmap, month calendar with each day's planned topic.
- Tested end to end locally against a copy of the vault (login, check-in, objective toggle, capture, events, threads, all pages).

### 3. GitHub repositories (created by Sachin; Claude cannot create repos)
| Repo | Visibility | Purpose |
| --- | --- | --- |
| `sachinanm/ai-learning-hub` | private | This app's code |
| `sachinanm/ai-learning-vault` | private | The Obsidian vault = the dashboard's data |

- Claude pushed the app code to `ai-learning-hub`.
- Claude pushed a snapshot of the vault folder `AI-Engineering-Vault/` (repo root) to `ai-learning-vault`, with a `.gitignore` for Obsidian UI state (`.obsidian/workspace*.json`), `.trash/`, `sync.log`.
- Added `sync.ps1` + `README-SYNC.md` to the vault (repo and PC folder).
- Note: `sachinanm/Monal-Trail` (travel website) was attached to the Claude project by mistake; unrelated to this dashboard.

### 4. GitHub fine-grained token (for the app to read/write the vault)
1. https://github.com/settings/personal-access-tokens/new
2. Name `ai-learning-hub`, expiration 1 year.
3. Repository access: **Only select repositories → `ai-learning-vault`**.
4. Permissions → Repository permissions → **Contents: Read and write** (Metadata: Read-only is added automatically). Nothing else.
5. Generate, copy once, paste only into Vercel.
- Renew before expiry: same page → token → **Regenerate**, then update `GITHUB_TOKEN` in Vercel and redeploy.

### 5. Random secrets
Generated in PowerShell (run once per secret):
```powershell
[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
```

### 6. Vercel deployment
1. https://vercel.com/new → Import `sachinanm/ai-learning-hub` (Vercel team: Hobby plan). Preset: Next.js, root `./`, default build settings.
2. Environment Variables (Production and Preview):

| Key | Value |
| --- | --- |
| `VAULT_REPO` | `sachinanm/ai-learning-vault` |
| `GITHUB_TOKEN` | fine-grained token from step 4 |
| `SESSION_SECRET` | random string (≥16 chars) |
| `CALENDAR_TOKEN` | random string |
| `DASHBOARD_PASSWORD` | sign-in password |

3. Deploy → URL `ai-learning-hub-neon-alpha.vercel.app`.
4. Every push to `main` auto-deploys.

### 7. First issue and fix
- **Symptom:** after sign-in, "This page couldn't load — A server error occurred".
- **Diagnosis:** added public `/api/health` (shows which settings exist and GitHub status codes, never content or secrets). It showed `SESSION_SECRET: false`; GitHub access was fine (repo 200).
- **Fix:** add `SESSION_SECRET` in Vercel → Settings → Environment Variables → Deployments → "…" → **Redeploy**. Env var changes only apply after a redeploy.
- Code change: the login page now names a missing `SESSION_SECRET` instead of crashing.

### 8. Connect the PC vault to GitHub (two-way sync)
In PowerShell:
```powershell
cd "C:\Users\sachi\OneDrive\Documents\Learning 2026-27\AI-Engineering-Vault"
git init -b main
git remote add origin https://github.com/sachinanm/ai-learning-vault.git
git fetch origin
git reset origin/main      # links existing files to the repo; changes/deletes nothing
.\sync.ps1                 # commit local edits, pull dashboard edits, push
```
Auto-sync every 5 minutes:
```powershell
schtasks /create /sc minute /mo 5 /tn "VaultSync" /tr "powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"C:\Users\sachi\OneDrive\Documents\Learning 2026-27\AI-Engineering-Vault\sync.ps1\""
```
- Check it: `schtasks /query /tn VaultSync`; log in `sync.log` in the vault folder.
- Remove it: `schtasks /delete /tn VaultSync /f`.

### 8b. First sync result (2026-12-11 22:40 IST)
- `git reset origin/main` showed one locally modified note (expected: the PC had newer edits than the snapshot).
- `.\sync.ps1` committed and pushed the PC's new notes as `vault: sync from PC 2026-12-11 22:40`. Two-way sync confirmed.
- Red "NativeCommandError" lines in PowerShell 5.1 were git progress on stderr, not failures. `sync.ps1` was updated to run git through `cmd /c` and log as UTF-8.
- `SESSION_SECRET` fixed by adding it with **Production** selected and redeploying; `/api/health` then showed all settings true.

### 9. Optional extras
- **Calendar:** Google Calendar → Other calendars → + → From URL → `https://<site>/api/calendar?token=<CALENDAR_TOKEN>`.
- **Portfolio:** create `AI Engineering Journey/20-Portfolio/Profile.md` with front matter (`name`, `headline`, `github`, `linkedin`, `published`). Set `published: true` to show `/portfolio`.
- **GitHub sign-in (instead of password):** create a GitHub OAuth App with callback `https://<site>/api/auth/callback`, then set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ALLOWED_GITHUB_LOGIN=sachinanm`.

---

## Troubleshooting checklist
1. Open `/api/health`. Every `env` value should be true/filled and `github.repo` should be `200`.
2. `github.repo` = 401 → token wrong/expired. 404 → token lacks access to `ai-learning-vault`.
3. Changed an env var? **Redeploy.**
4. Dashboard edits not in Obsidian? Run `.\sync.ps1` manually and read `sync.log`.

## 2026-12-11 23:10 IST: Token could read but not write (403)

- Symptom: ticking a checkbox did nothing; the new error banner showed `GitHub write failed (403): Resource not accessible by personal access token`.
- Cause: the fine-grained PAT had **Contents: Read-only** on `ai-learning-vault`.
- Fix: GitHub → Settings → Developer settings → Fine-grained tokens → token → Edit → Repository permissions → **Contents: Read and write** → Update. Same token value, so no Vercel change or redeploy needed.
- Lesson: test one real write on the live site after any token change. Every write shows up as a `dashboard: …` commit in the vault repo.
