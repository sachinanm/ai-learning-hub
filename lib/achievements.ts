export type Badge = { icon: string; name: string; desc: string; earned: boolean; progress: number };

/** Simple milestone badges and a level system derived from logged hours, streak and wins. */
export function achievements({ total, streak, days, wins }: { total: number; streak: number; days: number; wins: number }) {
  const level = Math.floor(Math.sqrt(total / 5)) + 1; // L2 at 5h, L3 at 20h, L4 at 45h, L5 at 80h…
  const cur = 5 * (level - 1) ** 2;
  const next = 5 * level ** 2;
  const titles = ["Explorer", "Apprentice", "Builder", "Engineer", "Senior Engineer", "Staff Engineer", "Principal", "Architect"];
  const mk = (icon: string, name: string, desc: string, value: number, goal: number): Badge => ({ icon, name, desc, earned: value >= goal, progress: Math.min(1, value / goal) });
  const badges = [
    mk("🌱", "First step", "Log your first session", days, 1),
    mk("🔥", "On fire", "3-day streak", streak, 3),
    mk("📅", "Full week", "7-day streak", streak, 7),
    mk("🧱", "Habit formed", "21-day streak", streak, 21),
    mk("⏱️", "10 hours", "10h deliberate practice", total, 10),
    mk("🚀", "50 hours", "50h deliberate practice", total, 50),
    mk("🏔️", "100 hours", "100h deliberate practice", total, 100),
    mk("🏆", "First win", "Log a resume-worthy win", wins, 1),
    mk("📈", "10 wins", "10 resume-worthy wins", wins, 10),
  ];
  return { level, title: titles[Math.min(level - 1, titles.length - 1)], xpInLevel: total - cur, xpForLevel: next - cur, badges };
}
