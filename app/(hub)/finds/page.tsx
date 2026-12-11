import FindsBoard from "@/components/FindsBoard";
import { config } from "@/lib/config";
import { AREAS } from "@/lib/gamemap";
import { getFinds, getLibrary } from "@/lib/finds";

export default async function Finds() {
  const [finds, library] = await Promise.all([getFinds(), getLibrary()]);
  const live = finds.filter((f) => f.status !== "dropped");
  const learned = finds.filter((f) => f.status === "done").length;
  const vaultName = process.env.OBSIDIAN_VAULT ?? "AI-Engineering-Vault";
  const obsidianBase = `obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encodeURIComponent(config.vaultRoot + "/")}`;
  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">SAVED FINDS</div>
          <h1>Reels, videos &amp; PDFs, <span className="grad-text">turned into learning</span></h1>
          <div className="chips">
            <span className="chip accent">📥 {live.filter((f) => f.status === "inbox").length} to sort</span>
            <span className="chip">🎯 {live.filter((f) => f.status === "this-week").length}/3 this week</span>
            <span className="chip">✅ {learned} learned</span>
            <span className="chip">📚 {library.length} PDFs</span>
          </div>
          <p className="muted small" style={{ marginTop: ".5rem" }}>Rule: a find only counts once you use it. Sort every find, keep at most 3 for this week, and drop the rest without guilt.</p>
        </div>
      </header>
      <FindsBoard finds={live.map((f) => ({ ...f }))} areas={[...AREAS]} library={library} obsidianBase={obsidianBase} />
    </>
  );
}
