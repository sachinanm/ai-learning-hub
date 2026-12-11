import { config, paths } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Public diagnostics: which settings are present and the GitHub status code per key path. Never returns content or secrets. */
export async function GET() {
  const env = {
    VAULT_REPO: config.vaultRepo || null,
    VAULT_BRANCH: config.vaultBranch,
    VAULT_ROOT: config.vaultRoot,
    GITHUB_TOKEN: !!config.githubToken,
    SESSION_SECRET: config.sessionSecret.length >= 16,
    DASHBOARD_PASSWORD: !!config.dashboardPassword,
    LOCAL_VAULT_DIR: !!config.localVaultDir,
  };
  const check = async (rel: string) => {
    if (!config.githubToken || !config.vaultRepo) return "not-configured";
    const full = [config.vaultRoot, rel].filter(Boolean).join("/").split("/").map(encodeURIComponent).join("/");
    try {
      const r = await fetch(`https://api.github.com/repos/${config.vaultRepo}/contents/${full}?ref=${encodeURIComponent(config.vaultBranch)}`, {
        cache: "no-store",
        headers: { Authorization: `Bearer ${config.githubToken}`, Accept: "application/vnd.github+json" },
      });
      return r.status;
    } catch (e) {
      return `fetch-error: ${(e as Error).message}`;
    }
  };
  let repo: number | string = "not-configured";
  let canWrite: boolean | string = "unknown";
  if (config.githubToken && config.vaultRepo) {
    const r = await fetch(`https://api.github.com/repos/${config.vaultRepo}`, { cache: "no-store", headers: { Authorization: `Bearer ${config.githubToken}` } });
    repo = r.status;
    if (r.ok) canWrite = !!(await r.json()).permissions?.push;
  }
  return Response.json({
    env,
    github: {
      repo,
      canWrite,
      root: await check(""),
      weeklyObjectives: await check(paths.weeklyObjectives),
      ledger: await check(paths.ledger),
      inbox: await check(paths.inbox),
    },
  });
}
