"use client";
import { useActionState } from "react";
import { passwordLogin } from "./actions";

export default function LoginForm() {
  const [error, action, pending] = useActionState(passwordLogin, null);
  return (
    <form action={action} className="stack">
      <label>
        Password
        <input type="password" name="password" required autoFocus autoComplete="current-password" />
      </label>
      {error && <p className="error">{error}</p>}
      <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
