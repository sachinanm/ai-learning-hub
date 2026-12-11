import { NextResponse } from "next/server";
import { config } from "@/lib/config";

export async function GET(req: Request) {
  if (!config.githubClientId) return NextResponse.redirect(new URL("/login?error=GitHub+sign-in+not+configured", req.url));
  const state = crypto.randomUUID();
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.githubClientId);
  url.searchParams.set("redirect_uri", new URL("/api/auth/callback", req.url).toString());
  url.searchParams.set("scope", "read:user");
  url.searchParams.set("state", state);
  const res = NextResponse.redirect(url);
  res.cookies.set("oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
