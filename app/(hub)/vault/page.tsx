import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { renderMarkdown, stripFrontmatter } from "@/lib/markdown";
import { findNote, listDir, readFile } from "@/lib/store";

export default async function Vault({ searchParams }: { searchParams: Promise<{ p?: string; find?: string }> }) {
  const { p = "", find } = await searchParams;
  if (find) {
    const hit = await findNote(find);
    if (hit) redirect(`/vault?p=${encodeURIComponent(hit)}`);
    return <p className="muted">No note named “{find}” found. <Link href="/vault">Browse vault</Link></p>;
  }
  if (p.split("/").includes("..")) notFound();
  const crumbs = p.split("/").filter(Boolean);
  const Crumbs = () => (
    <p className="small">
      <Link href="/vault">{config.vaultRoot || "Vault"}</Link>
      {crumbs.map((c, i) => <span key={i}> / <Link href={`/vault?p=${encodeURIComponent(crumbs.slice(0, i + 1).join("/"))}`}>{c}</Link></span>)}
    </p>
  );

  if (p.endsWith(".md")) {
    const md = await readFile(p);
    if (md === null) notFound();
    return (
      <>
        <Crumbs />
        <article className="card prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(stripFrontmatter(md)) }} />
        <p className="muted small">Edit this note in Obsidian; changes sync through GitHub.</p>
      </>
    );
  }

  const entries = (await listDir(p)).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1));
  return (
    <>
      <div className="page-head"><div><h1>Vault</h1><Crumbs /></div></div>
      <section className="card">
        <ul className="list">
          {entries.map((e) => (
            <li key={e.path}>
              {e.type === "dir" ? "📁 " : "📄 "}
              {e.type === "dir" || e.name.endsWith(".md")
                ? <Link href={`/vault?p=${encodeURIComponent(e.path)}`}>{e.name.replace(/\.md$/, "")}</Link>
                : <span className="muted">{e.name}</span>}
            </li>
          ))}
          {!entries.length && <li className="muted">Empty folder.</li>}
        </ul>
      </section>
    </>
  );
}
