import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "./session";

/** Call at the top of every server action and private page (defence in depth beyond proxy.ts). */
export async function requireAuth() {
  const jar = await cookies();
  const s = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!s) redirect("/login");
  return s;
}

export async function isAuthed() {
  const jar = await cookies();
  return !!(await verifySession(jar.get(SESSION_COOKIE)?.value));
}
