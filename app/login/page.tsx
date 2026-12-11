import { config } from "@/lib/config";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in · Questline" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const github = !!(config.githubClientId && config.githubClientSecret && config.allowedGithubLogin);
  return (
    <div className="login">
      <div className="card">
        <h1>Questline</h1>
        <p className="muted">Private dashboard. Sign in to continue.</p>
        {error && <p className="error">{error}</p>}
        {config.sessionSecret.length < 16 && (
          <p className="error">Setup issue: SESSION_SECRET is missing or shorter than 16 characters. Add it in Vercel → Settings → Environment Variables, then redeploy.</p>
        )}
        {github && (
          <p>
            <a className="button" href="/api/auth/github">Sign in with GitHub</a>
          </p>
        )}
        {config.dashboardPassword ? <LoginForm /> : !github && <p className="error">No sign-in method configured. Set DASHBOARD_PASSWORD or GitHub OAuth env vars.</p>}
        <p className="muted small"><a href="/welcome">← Home page</a> · <a href="/portfolio">Public portfolio →</a></p>
      </div>
    </div>
  );
}
