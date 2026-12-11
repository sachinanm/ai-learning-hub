import PostsBoard from "@/components/PostsBoard";
import { getPosts } from "@/lib/posts";
import { todayISO, addDays } from "@/lib/dates";

export default async function Posts() {
  const posts = await getPosts();
  const today = todayISO();
  const weekAgo = addDays(today, -6);
  const postedWeek = posts.filter((p) => p.status === "posted" && p.date >= weekAgo);
  const li = postedWeek.filter((p) => p.platform !== "X").length, x = postedWeek.filter((p) => p.platform !== "LinkedIn").length;
  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">BUILD IN PUBLIC</div>
          <h1>What goes to <span className="grad-text">LinkedIn &amp; 𝕏</span></h1>
          <div className="chips">
            <span className="chip accent">📅 This week: in {li}/3 · 𝕏 {x}/7</span>
            <span className="chip">✍️ {posts.filter((p) => p.status === "draft" || p.status === "ready").length} in progress</span>
            <span className="chip">✅ {posts.filter((p) => p.status === "posted").length} posted total</span>
          </div>
          <p className="muted small" style={{ marginTop: ".5rem" }}>Rhythm: 𝕏 daily TIL, LinkedIn 3× a week. Questline never posts for you. You copy, post and tick it here.</p>
        </div>
      </header>
      <PostsBoard posts={posts} />
    </>
  );
}
