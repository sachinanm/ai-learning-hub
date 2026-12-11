import Link from "next/link";
import { paths } from "@/lib/config";
import { readDocs } from "@/lib/vault";
import { agentDecisionAction } from "../actions";

type Item = { agent?: string; kind?: string; status?: string; created?: string; title?: string; target?: string };

const AGENTS = [
  ["Job Scout", "Finds AI/ML roles that match your profile and target band, scores fit, drafts a shortlist."],
  ["Outreach Writer", "Drafts tailored emails and referral requests for shortlisted roles."],
  ["Mail Sender", "Sends only what you approve here, then logs it to Events and Wins."],
  ["Content Agent", "Turns your daily check-ins into LinkedIn / X post drafts."],
] as const;

export default async function Jarvis() {
  const items = await readDocs<Item>(paths.agentQueue, 100);
  const pending = items.filter((i) => (i.data.status ?? "pending") === "pending");
  const decided = items.filter((i) => (i.data.status ?? "pending") !== "pending").slice(0, 20);
  return (
    <>
      <div className="page-head">
        <div><h1>Jarvis</h1><p className="muted">Approval queue for your future AI agents. Agents write drafts to <code>{paths.agentQueue}/</code>; nothing goes out until you approve it here.</p></div>
      </div>
      <div className="grid two">
        <section className="card">
          <h2>Waiting for you ({pending.length})</h2>
          <ul className="list">
            {pending.map((i) => (
              <li key={i.path}>
                <strong>{i.data.title ?? i.name}</strong> <span className="badge">{i.data.agent ?? "agent"}</span> <span className="badge">{i.data.kind}</span>
                <div className="muted small">{i.data.created} {i.data.target && `· to ${i.data.target}`}</div>
                <p className="small">{i.body.trim().slice(0, 280)}{i.body.length > 280 ? "…" : ""} <Link href={`/vault?p=${encodeURIComponent(i.path)}`}>Open</Link></p>
                <div className="row" style={{ maxWidth: 260 }}>
                  {(["approved", "rejected"] as const).map((d) => (
                    <form key={d} action={agentDecisionAction}>
                      <input type="hidden" name="path" value={i.path} /><input type="hidden" name="decision" value={d} />
                      <button className={`small ${d === "rejected" ? "ghost" : ""}`}>{d === "approved" ? "Approve" : "Reject"}</button>
                    </form>
                  ))}
                </div>
              </li>
            ))}
            {!pending.length && <li className="muted">Queue is empty.</li>}
          </ul>
          {decided.length > 0 && (<><h3 style={{ marginTop: "1rem" }}>Decided</h3><ul className="list">{decided.map((i) => <li key={i.path} className="small">{i.data.title ?? i.name} <span className={`badge ${i.data.status === "approved" ? "good" : "bad"}`}>{i.data.status}</span></li>)}</ul></>)}
        </section>
        <section className="card">
          <h2>Planned agents</h2>
          <ul className="list">{AGENTS.map(([n, d]) => <li key={n}><strong>{n}</strong> <span className="badge warn">planned</span><div className="muted small">{d}</div></li>)}</ul>
          <h3 style={{ marginTop: "1rem" }}>Queue item contract</h3>
          <pre className="small" style={{ whiteSpace: "pre-wrap" }}>{`---
agent: Content Agent
kind: linkedin-post | email | job-lead
title: "Day 6: TTL caches & clocks"
target: linkedin | someone@company.com
created: 2026-12-11 21:30
status: pending
---
Draft body in Markdown…`}</pre>
        </section>
      </div>
    </>
  );
}
