"use client";
import { useEffect, useState } from "react";

const THEMES = [["calm", "☀︎ Calm"], ["dusk", "☾ Dusk"]] as const;

export default function ThemeToggle() {
  const [theme, setTheme] = useState("calm");
  useEffect(() => { setTheme(document.documentElement.dataset.theme || "calm"); }, []);
  const pick = (t: string) => {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch {}
    setTheme(t);
  };
  return (
    <div className="theme-toggle" role="group" aria-label="Theme">
      {THEMES.map(([k, l]) => <button key={k} type="button" className={theme === k ? "on" : ""} onClick={() => pick(k)}>{l}</button>)}
    </div>
  );
}
