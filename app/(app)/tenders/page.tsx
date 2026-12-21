"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { getDecisions, getSubmitted, liveStatus, type Decision } from "@/lib/demoState";
import { AUDIT, OPPORTUNITIES, formatDate, scoreFor, sourceById, type Opportunity, type TenderStatus } from "@/lib/data";
import { statusLabel, statusGate } from "@/lib/gates";
import { Money } from "@/components/Money";
import { toUsd, useFx } from "@/lib/fx";

const STATUS_STYLE: Record<TenderStatus, string> = {
  Discovered: "bg-canvas text-ink",
  Extracted: "bg-canvas text-ink",
  Screened: "bg-brand-light text-brand",
  "Analyst Review": "bg-amber-100 text-amber-900",
  "Committee Review": "bg-purple-100 text-purple-900",
  Go: "bg-green-100 text-green-900",
  Pursuit: "bg-green-700 text-white",
  Hold: "bg-orange-100 text-orange-900",
  "No-Go": "bg-gray-200 text-gray-800",
  Closed: "bg-gray-200 text-gray-800",
};

const MAIN_FLOW: TenderStatus[] = ["Discovered", "Extracted", "Screened", "Analyst Review", "Committee Review"];

type Step = { from: TenderStatus | "—"; to: TenderStatus; actor: string; at: string; reason: string };

function historyOf(o: Opportunity, status: TenderStatus, live?: Decision): Step[] {
  const auditFor = (word: string) => AUDIT.find((a) => a.target === o.id && a.detail.includes(word));
  // Anchor the timeline so recorded decisions always come after the earlier steps.
  const decision = auditFor("Go") ?? auditFor("Hold") ?? auditFor("No-Go") ?? auditFor("withdrawn");
  const t0 = decision ? new Date(decision.at).getTime() - 48 * 3600_000 : new Date(o.retrievedAt).getTime();
  const at = (h: number) => new Date(t0 + h * 3600_000).toISOString();
  const steps: Step[] = [{ from: "—", to: "Discovered", actor: "System", at: at(0), reason: `Found on ${sourceById(o.sourceId)?.organisation ?? o.sourceId} (${o.changeStatus})` }];
  const reach = (s: TenderStatus) => {
    const order: TenderStatus[] = [...MAIN_FLOW];
    const target = ["Go", "No-Go", "Hold", "Pursuit"].includes(status) ? "Committee Review" : status === "Closed" ? "Discovered" : status;
    return order.indexOf(s) <= order.indexOf(target as TenderStatus);
  };
  if (reach("Extracted")) steps.push({ from: "Discovered", to: "Extracted", actor: "System", at: at(0.1), reason: `AI extraction ${o.ai.extractorVersion}, confidence ${Math.round(o.ai.confidence * 100)}%` });
  if (reach("Screened")) steps.push({ from: "Extracted", to: "Screened", actor: "System", at: at(0.2), reason: `Scored ${scoreFor(o.id)?.total ?? "–"} / 100 with rules v1.0` });
  if (reach("Analyst Review")) steps.push({ from: "Screened", to: "Analyst Review", actor: "Alex Morgan", at: at(20), reason: "Picked up for review" });
  if (reach("Committee Review")) steps.push({ from: "Analyst Review", to: "Committee Review", actor: "Alex Morgan", at: at(26), reason: "Draft report submitted to committee" });
  if (!live && ["Go", "No-Go", "Hold", "Pursuit"].includes(status)) {
    const d = status === "Pursuit" ? "Go" : status;
    const a = auditFor(d);
    steps.push({ from: "Committee Review", to: d as TenderStatus, actor: a?.actor ?? "Sam Rivera", at: a?.at ?? at(48), reason: a?.detail.replace(`${o.id} `, "") ?? "Committee decision recorded" });
  }
  if (status === "Pursuit") steps.push({ from: "Go", to: "Pursuit", actor: "Alex Morgan", at: at(72), reason: auditFor("submitted")?.detail.replace(`${o.id} `, "") ?? "Bid submitted – receipt retained" });
  if (live) {
    if (!steps.some((x) => x.to === "Committee Review")) steps.push({ from: "Analyst Review", to: "Committee Review", actor: "Alex Morgan", at: live.at, reason: "Submitted to committee" });
    steps.push({ from: "Committee Review", to: live.decision, actor: live.by, at: live.at, reason: [live.reason, live.conditions && `Conditions: ${live.conditions}`, live.holdOwner && `Owner ${live.holdOwner}, review ${live.reviewDate}`].filter(Boolean).join(" · ") });
  }
  if (status === "Closed") steps.push({ from: "Discovered", to: "Closed", actor: "System", at: auditFor("withdrawn")?.at ?? at(30), reason: "Withdrawn by buyer – kept as non-progression record" });
  return steps;
}

export default function TendersPage() {
  const { role } = useRole();
  const [status, setStatus] = useState<"" | TenderStatus>("");
  const [owner, setOwner] = useState("");
  const [due, setDue] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const fx = useFx();

  useEffect(() => { setSubmitted(getSubmitted()); setDecisions(getDecisions()); }, []);

  const rows = useMemo(() => {
    const now = new Date("2026-12-11T00:00:00Z").getTime();
    return OPPORTUNITIES.map((o) => ({
      ...o,
      status: liveStatus(o.id, o.status, submitted, decisions),
      owner: submitted.includes(o.id) ? o.owner ?? "Alex Morgan" : o.owner,
    }))
      .filter((o) => !status || o.status === status)
      .filter((o) => !owner || (owner === "Unassigned" ? !o.owner : o.owner === owner))
      .filter((o) => {
        if (!due) return true;
        const days = (new Date(o.closingDateTime).getTime() - now) / 86_400_000;
        return due === "30" ? days <= 30 : due === "60" ? days <= 60 : days > 60;
      })
      .filter((o) => !q.trim() || [o.id, o.title, o.buyer, o.country].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
      .sort((a, b) => a.closingDateTime.localeCompare(b.closingDateTime));
  }, [status, owner, due, q, submitted, decisions]);

  if (role && !canSee(role.id, "/tenders")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Tender register" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const all = OPPORTUNITIES.map((o) => liveStatus(o.id, o.status, submitted, decisions));
  const flowCounts: TenderStatus[] = ["Discovered", "Extracted", "Screened", "Analyst Review", "Committee Review", "Go", "Pursuit", "Hold", "No-Go", "Closed"];
  const owners = Array.from(new Set(OPPORTUNITIES.map((o) => o.owner).filter(Boolean))) as string[];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Tender register" subtitle="One governed record per tender. Every status change is logged with actor, time and reason." />

      <section className="card" aria-labelledby="flow-h">
        <h2 id="flow-h" className="text-sm font-semibold">Status flow</h2>
        <ol className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {flowCounts.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <button onClick={() => setStatus(status === s ? "" : s)} aria-pressed={status === s}
                className={`rounded-full px-3 py-1 font-semibold transition ${STATUS_STYLE[s]} ${status === s ? "ring-2 ring-brand ring-offset-1" : ""}`}>
                {statusLabel(s)} · {all.filter((x) => x === s).length}
              </button>
              {i < 4 && <span aria-hidden="true" className="text-ink-faint">→</span>}
              {i === 4 && <span aria-hidden="true" className="text-ink-faint">→ Gate 3 decision:</span>}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-ink-soft">No-Bid and Closed records are kept as non-progression history, never deleted.</p>
      </section>

      <div className="card flex flex-wrap items-end gap-4">
        <div className="flex min-w-[220px] flex-1 flex-col gap-1">
          <label htmlFor="f-q" className="text-sm font-semibold">Search</label>
          <input id="f-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ID, title, buyer, country" className="rounded-md border border-line px-3 py-2" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-status" className="text-sm font-semibold">Status</label>
          <select id="f-status" value={status} onChange={(e) => setStatus(e.target.value as TenderStatus | "")} className="rounded-md border border-line px-3 py-2">
            <option value="">All</option>{flowCounts.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-owner" className="text-sm font-semibold">Owner</label>
          <select id="f-owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">All</option>{owners.map((o) => <option key={o}>{o}</option>)}<option>Unassigned</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-due" className="text-sm font-semibold">Closing</label>
          <select id="f-due" value={due} onChange={(e) => setDue(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">Any time</option><option value="30">Within 30 days</option><option value="60">Within 60 days</option><option value="later">After 60 days</option>
          </select>
        </div>
        <span className="pb-2 text-sm text-ink-soft">Showing {rows.length} of {OPPORTUNITIES.length}</span>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className=" text-xs text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3" style={{ width: "34%" }}>Tender</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Status</th>
              <th scope="col" className="px-4 py-3" style={{ width: "8%" }}>Score</th>
              <th scope="col" className="px-4 py-3" style={{ width: "12%" }}>Closing</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Value</th>
              <th scope="col" className="px-4 py-3" style={{ width: "12%" }}>Owner</th>
              <th scope="col" className="px-4 py-3" style={{ width: "6%" }}><span className="sr-only">History</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const sc = scoreFor(o.id);
              const isOpen = open === o.id;
              return (
                <FragmentRow key={o.id}>
                  <tr className="border-t border-line align-top">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className="font-semibold">{o.title}</div>
                      <div className="text-xs text-ink-soft">{o.id} · {o.buyer} · {o.country}</div>
                    </th>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{statusLabel(o.status)}</span>{(decisions[o.id]?.gate ?? statusGate(o.status)) && <span className="ml-1.5 text-xs text-ink-soft">Gate {decisions[o.id]?.gate ?? statusGate(o.status)}</span>}</td>
                    <td className="px-4 py-3">{sc?.total ?? "—"}</td>
                    <td className="px-4 py-3">{formatDate(o.closingDateTime)}</td>
                    <td className="px-4 py-3" data-sort-value={o.estimatedValue == null ? -1 : (toUsd(o.estimatedValue, o.currency, fx) ?? -1)}><Money v={o.estimatedValue} cur={o.currency} /></td>
                    <td className="px-4 py-3">{o.owner ?? <span className="text-ink-soft">Unassigned</span>}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setOpen(isOpen ? null : o.id)} aria-expanded={isOpen} className="text-brand underline">{isOpen ? "Hide" : "Open"}</button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-canvas/60">
                      <td colSpan={7} className="px-4 py-4">
                        <div className="grid gap-5 lg:grid-cols-3">
                          <div className="lg:col-span-2">
                            <h3 className="font-semibold">Status history</h3>
                            <ol className="mt-2 space-y-3 border-l-2 border-brand/40 pl-4">
                              {historyOf(o, decisions[o.id] ? "Committee Review" : o.status, decisions[o.id]).map((h, i) => (
                                <li key={i}>
                                  <div className="text-sm"><b>{h.from} → {h.to}</b></div>
                                  <div className="text-xs text-ink-soft">{h.actor} · {new Date(h.at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                                  <div className="text-xs">Reason: {h.reason}</div>
                                </li>
                              ))}
                            </ol>
                          </div>
                          <div>
                            <h3 className="font-semibold">Record</h3>
                            <dl className="mt-2 grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 text-xs">
                              <dt className="text-ink-soft">Source</dt><dd>{sourceById(o.sourceId)?.organisation}</dd>
                              <dt className="text-ink-soft">Reference</dt><dd className="font-mono">{o.sourceRef}</dd>
                              <dt className="text-ink-soft">Routing</dt><dd>{sc?.routing ?? "Not scored"}</dd>
                              <dt className="text-ink-soft">Method</dt><dd>{o.procurementMethod}</dd>
                              <dt className="text-ink-soft">Timezone</dt><dd>{o.timezone}</dd>
                            </dl>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Link href={`/discovery/detail?id=${o.id}`} className="btn-secondary px-3 py-1.5">Extraction</Link>
                              {sc && <Link href={`/screening?id=${o.id}`} className="btn-secondary px-3 py-1.5">Score</Link>}
                              {sc && <Link href={`/screening/report?id=${o.id}`} className="btn-secondary px-3 py-1.5">Report</Link>}
                              {["Screened", "Analyst Review"].includes(o.status) && role?.id === "analyst" && <Link href={`/tenders/review?id=${o.id}`} className="btn-primary px-3 py-1.5">Review</Link>}
                              {o.status === "Committee Review" && canSee(role?.id ?? "staff", "/committee") && <Link href="/committee" className="btn-primary px-3 py-1.5">Decide</Link>}
                              {["Go", "Pursuit"].includes(o.status) && <Link href="/workspaces" className="btn-primary px-3 py-1.5">Workspace</Link>}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </FragmentRow>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
