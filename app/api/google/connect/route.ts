import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { GOOGLE_SCOPE } from "@/lib/google";

export async function GET(req: Request) {
  if (!config.googleClientId) return NextResponse.redirect(new URL("/events?saved=Set+GOOGLE_CLIENT_ID+first", req.url));
  const state = crypto.randomUUID();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.googleClientId);
  url.searchParams.set("redirect_uri", new URL("/api/google/callback", req.url).toString());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_SCOPE);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);
  const res = NextResponse.redirect(url);
  res.cookies.set("g_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
