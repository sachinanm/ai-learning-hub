import { NextResponse, type NextRequest } from "next/server";
import { config } from "@/lib/config";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

const page = (title: string, body: string) =>
  new NextResponse(
    `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<body style="font:15px/1.6 system-ui;background:#07080d;color:#ecedf3;max-width:640px;margin:3rem auto;padding:0 1rem">
<h2>${title}</h2>${body}<p><a style="color:#8b7cff" href="/events">← Back to Calendar</a></p></body>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );

/** Exchanges the OAuth code and shows the refresh token ONCE so the owner can store it in Vercel (never written to git). */
export async function GET(req: NextRequest) {
  if (!(await verifySession(req.cookies.get(SESSION_COOKIE)?.value))) return NextResponse.redirect(new URL("/login", req.url));
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || state !== req.cookies.get("g_state")?.value) return page("Google sign-in expired", "<p>Please try connecting again.</p>");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: config.googleClientId, client_secret: config.googleClientSecret,
      redirect_uri: new URL("/api/google/callback", req.url).toString(), grant_type: "authorization_code",
    }),
  });
  const j = await res.json();
  if (!j.refresh_token) return page("No refresh token returned", `<p>Google did not return a refresh token (${String(j.error ?? "unknown")}). Remove the app's access at myaccount.google.com/permissions and connect again.</p>`);
  const esc = String(j.refresh_token).replace(/[<>&"]/g, "");
  const out = page(
    "Google Calendar authorised ✅",
    `<p>Last step: in <b>Vercel → ai-learning-hub → Settings → Environment Variables</b> add:</p>
<p>Key: <code>GOOGLE_REFRESH_TOKEN</code><br>Value:</p>
<textarea readonly onclick="this.select()" style="width:100%;height:90px;background:#11131c;color:#ecedf3;border:1px solid #333;border-radius:8px;padding:.6rem;font:13px monospace">${esc}</textarea>
<p>Then <b>Deployments → … → Redeploy</b>. Treat this value like a password: don't share it or paste it in chat. This page is shown once.</p>`,
  );
  out.cookies.delete("g_state");
  return out;
}
