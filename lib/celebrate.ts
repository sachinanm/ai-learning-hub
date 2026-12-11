/** Tiny client-side reward: floating "+XP" text and optional confetti at the clicked element. No dependencies. */
export function celebrate(el: Element | null, text: string, confetti = false) {
  if (typeof document === "undefined" || !el) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = el.getBoundingClientRect();
  const box = document.createElement("div");
  box.className = "xp-float";
  box.style.left = `${r.left + r.width / 2}px`;
  box.style.top = `${r.top}px`;
  box.textContent = text;
  document.body.appendChild(box);
  if (confetti) {
    const c = document.createElement("div");
    c.className = "xp-confetti";
    c.style.left = `${r.left + r.width / 2}px`;
    c.style.top = `${r.top + r.height / 2}px`;
    for (let i = 0; i < 22; i++) { const s = document.createElement("i"); s.style.setProperty("--i", String(i)); c.appendChild(s); }
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1400);
  }
  setTimeout(() => box.remove(), 1300);
}
