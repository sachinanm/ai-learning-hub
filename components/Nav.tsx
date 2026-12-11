"use client";
import ThemeToggle from "./ThemeToggle";
import Link from "next/link";
import { usePathname } from "next/navigation";

type L = readonly [string, string, string];
const GROUPS: { label: string; links: readonly L[] }[] = [
  { label: "Daily", links: [["/", "◉", "Today"], ["/capture", "✎", "Capture"], ["/events", "▦", "Calendar"]] },
  { label: "Grow", links: [["/progress", "↗", "Roadmap"], ["/skills", "✷", "Skills"], ["/projects", "◆", "Projects"], ["/practice", "⌘", "Practice"], ["/wins", "★", "Wins"], ["/posts", "✎", "Posts"], ["/finds", "◎", "Finds"]] },
  { label: "Connect", links: [["/discuss", "◌", "Discuss"], ["/jarvis", "✦", "Jarvis"], ["/vault", "▤", "Vault"]] },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export default function Nav() {
  const path = usePathname();
  return (
    <>
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="logo">Q</span>Questline</Link>
        {GROUPS.map((g) => (
          <nav key={g.label} className="navgroup">
            <div className="label">{g.label}</div>
            {g.links.map(([href, ico, label]) => (
              <Link key={href} href={href} className={`navlink ${isActive(path, href) ? "active" : ""}`}><span className="ico">{ico}</span>{label}</Link>
            ))}
          </nav>
        ))}
        <div className="spacer" />
        <ThemeToggle />
        <nav className="navgroup">
          <Link href="/welcome" className="navlink"><span className="ico">⌂</span>Home page</Link>
          <Link href="/portfolio" target="_blank" className="navlink"><span className="ico">↗</span>Public portfolio</Link>
          <form action="/api/auth/logout" method="post"><button className="ghost small" style={{ width: "100%" }}>Sign out</button></form>
        </nav>
      </aside>
      <nav className="topbar">
        {GROUPS.flatMap((g) => g.links).map(([href, , label]) => (
          <Link key={href} href={href} className={isActive(path, href) ? "active" : ""}>{label}</Link>
        ))}
      </nav>
    </>
  );
}
