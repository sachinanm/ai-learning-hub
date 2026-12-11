import Link from "next/link";
import { paths } from "@/lib/config";
import { parseTables, plain, type Table } from "@/lib/markdown";
import { readFile } from "@/lib/store";
import { getWeeks } from "@/lib/vault";
import { CURRICULUM, getRoadmap } from "@/lib/roadmap";

function status(s: string) {
  const t = plain(s);
  const cls = /✅|done|complete|passed/i.test(t) ? "good" : /🟡|progress|intermediate/i.test(t) ? "warn" : "";
  return <span className={`badge ${cls}`}>{t.replace(/^[⬜🟡✅🟢🔴]\s*/u, "") || "—"}</span>;
}

function SimpleTable({ t, statusCols = [] }: { t: Table; statusCols?: number[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{t.headers.map((h, i) => <th key={i}>{plain(h)}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{statusCols.includes(j) ? status(c) : plain(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default async function Progress() {
  const [lp, sm, ir, weeks] = await Promise.all([
    readFile(paths.learningProgress), readFile(paths.skillsMatrix), readFile(paths.interviewReadiness), getWeeks(),
  ]);
  const roadmap = await getRoadmap();
  const lpTables = parseTables(lp ?? "");
  const areas = lpTables.find((t) => t.headers.some((h) => /concepts done/i.test(h)));
  const counters = lpTables.find((t) => t.headers.some((h) => /completed/i.test(h)));
  const skills = parseTables(sm ?? "").find((t) => t.headers.some((h) => /domain/i.test(h)));
  const irTables = parseTables(ir ?? "");
  const allObjectives = weeks.flatMap((w) => w.items);
  const doneObjectives = allObjectives.filter((o) => o.done).length;

  const areaRows = (areas?.rows ?? []).map((r) => {
    const idx = areas!.headers.findIndex((h) => /concepts done/i.test(h));
    const m = (r[idx] ?? "").match(/(\d+)\s*\/\s*(\d+)/);
    return { name: plain(r[0]), done: m ? Number(m[1]) : 0, total: m ? Number(m[2]) : 0 };
  });
  const conceptsDone = areaRows.reduce((a, r) => a + r.done, 0);
  const conceptsTotal = areaRows.reduce((a, r) => a + r.total, 0) || 160;

  return (
    <>
      <div className="page-head">
        <div><h1>Progress</h1><p className="muted">Live from your vault dashboards. Update the source notes in Obsidian; this page follows.</p></div>
      </div>
      <section className="card" style={{ marginBottom: "1rem" }}>
        <h2>Roadmap · week {roadmap.week} of {roadmap.totalWeeks}</h2>
        <div className="roadmap">
          {roadmap.phases.map((p) => {
            const cls = roadmap.week > p.toWeek ? "past" : roadmap.current === p ? "now" : "";
            return (
              <div key={p.name} className={`ph ${cls}`} title={`${p.ml} · ${p.interview}`}>
                <b>{p.name}</b>
                <span className="muted">W{p.fromWeek}{p.toWeek !== p.fromWeek && `–${p.toWeek}`} · {p.start.slice(5)}</span>
                <div>{p.core}</div>
                <div className="muted">{p.milestone}</div>
                {p.jarvis && <div style={{ marginTop: ".3rem" }}>🤖 {p.jarvis}</div>}
              </div>
            );
          })}
        </div>
        <p className="small"><Link href={`/vault?p=${encodeURIComponent(CURRICULUM)}`}>Open the plan →</Link></p>
      </section>
      <div className="grid stats" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><div className="value">{conceptsDone}/{conceptsTotal}</div><div className="label">concepts verified</div>
          <div className="bar" style={{ marginTop: ".4rem" }}><span style={{ width: `${(conceptsDone / conceptsTotal) * 100}%` }} /></div></div>
        <div className="card stat"><div className="value">{doneObjectives}/{allObjectives.length}</div><div className="label">weekly objectives done</div>
          <div className="bar" style={{ marginTop: ".4rem" }}><span style={{ width: `${allObjectives.length ? (doneObjectives / allObjectives.length) * 100 : 0}%` }} /></div></div>
      </div>
      <div className="grid two">
        <section className="card">
          <h2>Curriculum areas</h2>
          {areaRows.length ? (
            <ul className="list">
              {areaRows.map((a) => (
                <li key={a.name}>
                  <div className="row" style={{ alignItems: "center" }}><span>{a.name}</span><span className="muted small" style={{ textAlign: "right" }}>{a.done}/{a.total}</span></div>
                  <div className="bar"><span style={{ width: `${a.total ? (a.done / a.total) * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No area table found in Learning-Progress.md.</p>}
          <p className="small"><Link href={`/vault?p=${encodeURIComponent(paths.learningProgress)}`}>Open Learning-Progress →</Link></p>
        </section>
        {counters && (
          <section className="card"><h2>Overall counters</h2><SimpleTable t={counters} statusCols={[3]} /></section>
        )}
      </div>
      {skills && (
        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Skills matrix</h2>
          <SimpleTable t={skills} statusCols={[1]} />
          <p className="small"><Link href={`/vault?p=${encodeURIComponent(paths.skillsMatrix)}`}>Open Skills-Matrix →</Link></p>
        </section>
      )}
      {irTables.map((t, i) => (
        <section className="card" style={{ marginTop: "1rem" }} key={i}>
          <h2>Interview readiness {i === 0 ? "· AI Engineer track" : i === 1 ? "· ML Engineer track" : ""}</h2>
          <SimpleTable t={t} statusCols={t.headers.map((h, j) => (/status|passed/i.test(h) ? j : -1)).filter((j) => j >= 0)} />
        </section>
      ))}
    </>
  );
}
