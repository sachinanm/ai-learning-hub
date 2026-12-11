"use client";
import { useEffect, useState } from "react";
import LoginForm from "@/app/login/LoginForm";

/** Apple-style frosted sign-in sheet that pops over the landing page. */
export default function LoginSheet({ label, className, authed }: { label: string; className?: string; authed?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);
  if (authed) return <a href="/" className={className}>{label.replace(/sign in/i, "Open dashboard")}</a>;
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Sign in" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="sheet-x" aria-label="Close" onClick={() => setOpen(false)}>×</button>
            <div className="sheet-logo">Q</div>
            <h2>Welcome back</h2>
            <p className="muted small">Sign in to Questline</p>
            <LoginForm />
          </div>
        </div>
      )}
    </>
  );
}
