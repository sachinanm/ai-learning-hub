// Signed session cookie using Web Crypto (works in proxy and in route handlers).
import { config } from "./config";

export const SESSION_COOKIE = "hub_session";
const enc = new TextEncoder();

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  arr.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(data: string): Promise<string> {
  if (!config.sessionSecret || config.sessionSecret.length < 16) throw new Error("SESSION_SECRET must be set (16+ chars)");
  const key = await crypto.subtle.importKey("raw", enc.encode(config.sessionSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function createSession(sub: string, days = 30): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ sub, exp: Date.now() + days * 864e5 })));
  return `${payload}.${await hmac(payload)}`;
}

export async function verifySession(token: string | undefined): Promise<{ sub: string } | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    if (!safeEqual(sig, await hmac(payload))) return null;
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof json.exp !== "number" || json.exp < Date.now()) return null;
    return { sub: String(json.sub) };
  } catch {
    return null;
  }
}

/** Constant-time password check (compares HMACs so lengths don't leak). */
export async function checkPassword(input: string): Promise<boolean> {
  if (!config.dashboardPassword) return false;
  return safeEqual(await hmac(`pw:${input}`), await hmac(`pw:${config.dashboardPassword}`));
}
