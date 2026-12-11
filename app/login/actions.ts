"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { checkPassword, createSession, SESSION_COOKIE } from "@/lib/session";

export async function passwordLogin(_prev: string | null, form: FormData): Promise<string | null> {
  const pw = String(form.get("password") ?? "");
  if (!config.sessionSecret || config.sessionSecret.length < 16) return "SESSION_SECRET is missing in Vercel environment variables.";
  if (!(await checkPassword(pw))) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return "Wrong password.";
  }
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSession("owner"), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86400,
  });
  redirect("/");
}
