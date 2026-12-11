import { NextResponse, type NextRequest } from "next/server";
import { config } from "@/lib/config";
import { createSession, SESSION_COOKIE } from "@/lib/session";

export async function GET(req: NextRequest) {
  const fail = (msg: string) => NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, req.url));
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || state !== req.cookies.get("oauth_state")?.value) return fail("Sign-in expired, try again.");

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: config.githubClientId, client_secret: config.githubClientSecret, code }),
  });
  const token = (await tokenRes.json()).access_token as string | undefined;
  if (!token) return fail("GitHub sign-in failed.");
  const user = await (await fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${token}` } })).json();
  if (String(user.login ?? "").toLowerCase() !== config.allowedGithubLogin) return fail("This GitHub account is not allowed.");

  const res = NextResponse.redirect(new URL("/", req.url));
  res.cookies.set(SESSION_COOKIE, await createSession(user.login), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400,
  });
  res.cookies.delete("oauth_state");
  return res;
}
