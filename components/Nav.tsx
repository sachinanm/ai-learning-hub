"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/", "Today"],
  ["/capture", "Capture"],
  ["/progress", "Progress"],
  ["/events", "Events"],
  ["/discuss", "Discuss"],
  ["/wins", "Wins"],
  ["/jarvis", "Jarvis"],
  ["/vault", "Vault"],
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav">
      <Link href="/" className="brand">AI Learning Hub</Link>
      <div className="links">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={(href === "/" ? path === "/" : path.startsWith(href)) ? "active" : ""}>
            {label}
          </Link>
        ))}
        <Link href="/portfolio" target="_blank">Portfolio ↗</Link>
      </div>
      <form action="/api/auth/logout" method="post">
        <button className="ghost small">Sign out</button>
      </form>
    </nav>
  );
}
