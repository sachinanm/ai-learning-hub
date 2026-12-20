import CertBadges from "@/components/CertBadges";
import DsaBoard from "@/components/DsaBoard";
import { getCerts, getDsa } from "@/lib/practice";

export default async function Practice() {
  const [dsa, all] = await Promise.all([getDsa(), getCerts()]);
  const certs = all.filter((c) => !c.free);
  const courses = all.filter((c) => c.free);
  const earned = certs.filter((c) => c.done).length;
  return (
    <>
      <header className="map-hero">
        <div>
          <div className="muted small mono">PRACTICE ARENA</div>
          <h1>Reps that get you <span className="grad-text">through interviews</span></h1>
          <div className="chips">
            <span className="chip accent">🧩 {dsa.reduce((a, p) => a + p.solved, 0)}/150 NeetCode</span>
            <span className="chip">🎓 {earned}/{certs.length} certifications</span>
            {courses.length > 0 && <span className="chip">🆓 {courses.filter((c) => c.done).length}/{courses.length} free courses</span>}
          </div>
        </div>
      </header>
      <section className="card glow" style={{ marginBottom: "1.25rem" }}>
        <h2>🧩 DSA · NeetCode 150</h2>
        <DsaBoard patterns={dsa} />
      </section>
      <section className="card">
        <h2>🎓 Certification badges <span className="muted small" style={{ textTransform: "none", letterSpacing: 0 }}>tap a medal for details</span></h2>
        {certs.length ? <CertBadges certs={certs} /> : <p className="muted">Certification roadmap note not found.</p>}
      </section>
      {courses.length > 0 && (
        <section className="card" style={{ marginTop: "1.25rem" }}>
          <h2>🆓 Free course certificates <span className="muted small" style={{ textTransform: "none", letterSpacing: 0 }}>in mentor order · dates are on your calendar</span></h2>
          <CertBadges certs={courses} />
        </section>
      )}
    </>
  );
}
