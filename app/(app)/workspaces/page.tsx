"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { LIBRARY, OPPORTUNITIES, canSeeDoc, formatDate, formatMoney } from "@/lib/data";
import { getDecisions, getSubmitted, liveStatus } from "@/lib/demoState";

const STAGES = ["Qualify", "Mobilize", "Consolidate", "Review", "Submission", "Win / Loss", "Close-out"] as const;

const COMPLIANCE = [
  "All mandatory eligibility documents attached",
  "Technical proposal answers every evaluation criterion",
  "Pricing schedule completed in the buyer’s format",
  "Bid security / guarantee arranged",
  "Partner and subcontractor agreements signed",
  "Risk review completed and accepted",
];
const COMPLETION = ["Final read-through done", "Signatures and stamps in place", "File names and formats match the instructions", "Upload tested on the buyer’s portal"];

const RACI = [
  { task: "Technical proposal", r: "Alex Morgan", a: "Jordan Lee", c: "Energy Solutions", i: "Tender Committee" },
  { task: "Pricing and budget", r: "Morgan Ellis", a: "Jordan Lee", c: "Procurement", i: "Tender Committee" },
  { task: "Compliance and legal", r: "Alex Morgan", a: "Sam Rivera", c: "Governance & Admin", i: "Business Owner" },
  { task: "Submission", r: "Alex Morgan", a: "Sam Rivera", c: "IT / Security", i: "All" },
];

type WS = {
  stage: number;
  compliance: boolean[];
  completion: boolean[];
  deviations: { item: string; reason: string }[];
  budget: { estimate: number; approved: number };
  pulled: string[];
  approval: "none" | "requested" | "approved";
  approvedBy?: string;
  submitted?: { at: string; receipt: string };
  withdrawn?: { reason: string };
};

const fresh = (): WS => ({
  stage: 1, compliance: COMPLIANCE.map(() => false), completion: COMPLETION.map(() => false), deviations: [],
  budget: { estimate: 18500, approved: 20000 }, pulled: [], approval: "none",
});
const key = (id: string) => `tmp-workspace-${id}`;

export default function WorkspacesPage() {
  const { role } = useRole();
  const [ids, setIds] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [ws, setWs] = useState<WS>(fresh());
  const [devItem, setDevItem] = useState("");
  const [devReason, setDevReason] = useState("");
  const [wReason, setWReason] = useState("");
  const [showWithdraw, setShowWithdraw] = useState(false);

  useEffect(() => {
    const sub = getSubmitted(), dec = getDecisions();
    const list = OPPORTUNITIES.filter((o) => ["Go", "Pursuit"].includes(liveStatus(o.id, o.status, sub, dec))).map((o) => o.id);
    setIds(list);
    setSel((s) => s ?? list[0] ?? null);
  }, []);

  useEffect(() => {
    if (!sel) return;
    const o = OPPORTUNITIES.find((x) => x.id === sel)!;
    try {
      const saved = sessionStorage.getItem(key(sel));
      if (saved) return setWs(JSON.parse(saved));
    } catch {}
    // The sample tender already in Pursuit shows a submitted bid.
    setWs(o.status === "Pursuit"
      ? { ...fresh(), stage: 5, compliance: COMPLIANCE.map(() => true), completion: COMPLETION.map(() => true), approval: "approved", approvedBy: "Sam Rivera", submitted: { at: "2026-12-05T16:00:00Z", receipt: "RCPT-WB-55821" } }
      : fresh());
  }, [sel]);

  const update = (next: WS) => {
    setWs(next);
    if (sel) try { sessionStorage.setItem(key(sel), JSON.stringify(next)); } catch {}
  };

  const docs = useMemo(
    () => LIBRARY.documents.filter((d) => role && canSeeDoc(role.id, d) && d.status === "Approved" && ["Template", "Capability evidence", "Register", "Profile", "Certificate"].includes(d.type)),
    [role],
  );

  if (role && !canSee(role.id, "/workspaces")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Bid workspaces" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const o = OPPORTUNITIES.find((x) => x.id === sel);
  const canEdit = role?.id === "analyst" && !ws.submitted && !ws.withdrawn;
  const canApprove = role?.id === "committee" || role?.id === "owner";
  const allCompliance = ws.compliance.every(Boolean);
  const allCompletion = ws.completion.every(Boolean);
  const overBudget = ws.budget.estimate > ws.budget.approved;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Bid workspaces" subtitle="Prepare and submit the bid for each approved tender." />

      {!ids.length ? (
        <div className="card text-ink-soft">No approved tenders yet. The Tender Committee records a Go decision in the Committee queue.</div>
      ) : (
        <>
          <div className="card flex flex-wrap items-end gap-4">
            <div className="flex min-w-[280px] flex-1 flex-col gap-1">
              <label htmlFor="ws" className="text-sm font-semibold">Workspace</label>
              <select id="ws" value={sel ?? ""} onChange={(e) => setSel(e.target.value)} className="rounded-md border border-line px-3 py-2">
                {ids.map((i) => { const t = OPPORTUNITIES.find((x) => x.id === i)!; return <option key={i} value={i}>{t.id} – {t.title}</option>; })}
              </select>
            </div>
            {o && <div className="text-sm"><div className="text-xs text-ink-soft">Closes</div><b>{formatDate(o.closingDateTime)}</b> · {formatMoney(o.estimatedValue, o.currency)}</div>}
          </div>

          {o && (
            <>
              {/* Stage tracker */}
              <section className="card" aria-labelledby="stage-h">
                <h2 id="stage-h" className="text-base font-semibold">Bid stages</h2>
                <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {STAGES.map((s, i) => {
                    const state = i < ws.stage ? "done" : i === ws.stage ? "current" : "todo";
                    return (
                      <li key={s} className={`rounded-md border px-3 py-2 text-sm ${state === "done" ? "border-green-600 bg-green-50" : state === "current" ? "border-brand bg-brand-light font-semibold" : "border-line"}`}>
                        <span className="block text-xs text-ink-soft">Step {i + 1}{state === "done" ? " · done" : state === "current" ? " · current" : ""}</span>{s}
                      </li>
                    );
                  })}
                </ol>
                {canEdit && ws.stage < 4 && (
                  <button onClick={() => update({ ...ws, stage: ws.stage + 1 })} className="btn-secondary mt-3">Mark “{STAGES[ws.stage]}” done</button>
                )}
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                {/* Compliance */}
                <section className="card" aria-labelledby="comp-h">
                  <h2 id="comp-h" className="text-base font-semibold">Compliance and risk checklist</h2>
                  <ul className="mt-3 space-y-2">
                    {COMPLIANCE.map((c, i) => (
                      <li key={c}><label className="flex items-start gap-3 text-sm">
                        <input type="checkbox" className="mt-0.5 h-4 w-4" disabled={!canEdit} checked={ws.compliance[i]}
                          onChange={(e) => update({ ...ws, compliance: ws.compliance.map((v, j) => (j === i ? e.target.checked : v)) })} />{c}
                      </label></li>
                    ))}
                  </ul>
                </section>

                {/* Budget */}
                <section className="card" aria-labelledby="bud-h">
                  <h2 id="bud-h" className="text-base font-semibold">Budget verification</h2>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="b-est" className="text-sm font-semibold">Bid cost estimate (USD)</label>
                      <input id="b-est" type="number" disabled={!canEdit} value={ws.budget.estimate} onChange={(e) => update({ ...ws, budget: { ...ws.budget, estimate: Number(e.target.value) } })} className="rounded-md border border-line px-3 py-2" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-semibold">Approved bid budget</span>
                      <span className="py-2">USD {ws.budget.approved.toLocaleString("en-US")}</span>
                    </div>
                  </div>
                  <p className={`mt-3 rounded-md px-3 py-2 text-sm ${overBudget ? "bg-red-50 text-red-900" : "bg-green-50 text-green-900"}`}>
                    {overBudget ? `Over budget by USD ${(ws.budget.estimate - ws.budget.approved).toLocaleString("en-US")}. Needs Business Owner approval.` : "Within the approved bid budget."}
                  </p>
                  <p className="mt-2 text-xs text-ink-soft">Financial template: pricing schedule from the Readiness Library (Procurement).</p>
                </section>
              </div>

              {/* RACI */}
              <section className="card p-0" aria-labelledby="raci-h">
                <h2 id="raci-h" className="border-b border-line px-5 py-3 text-base font-semibold">RACI</h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-ink-soft">
                      <tr><th scope="col" className="px-5 py-2" style={{ width: "28%" }}>Task</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Responsible</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Accountable</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Consulted</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Informed</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {RACI.map((r) => <tr key={r.task}><th scope="row" className="px-5 py-2 text-left font-semibold">{r.task}</th><td className="px-5 py-2">{r.r}</td><td className="px-5 py-2">{r.a}</td><td className="px-5 py-2">{r.c}</td><td className="px-5 py-2">{r.i}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                {/* Deviations */}
                <section className="card" aria-labelledby="dev-h">
                  <h2 id="dev-h" className="text-base font-semibold">Deviation register</h2>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {ws.deviations.map((d, i) => <li key={i} className="py-2"><b>{d.item}</b><div className="text-xs text-ink-soft">{d.reason}</div></li>)}
                    {!ws.deviations.length && <li className="py-2 text-ink-soft">No deviations from the buyer’s requirements.</li>}
                  </ul>
                  {canEdit && (
                    <div className="mt-3 grid gap-2">
                      <label htmlFor="dev-i" className="sr-only">Deviation</label>
                      <input id="dev-i" value={devItem} onChange={(e) => setDevItem(e.target.value)} placeholder="Deviation, e.g. Warranty 2 years instead of 3" className="rounded-md border border-line px-3 py-2 text-sm" />
                      <label htmlFor="dev-r" className="sr-only">Reason</label>
                      <input id="dev-r" value={devReason} onChange={(e) => setDevReason(e.target.value)} placeholder="Reason" className="rounded-md border border-line px-3 py-2 text-sm" />
                      <button disabled={!devItem.trim() || !devReason.trim()} onClick={() => { update({ ...ws, deviations: [...ws.deviations, { item: devItem.trim(), reason: devReason.trim() }] }); setDevItem(""); setDevReason(""); }} className="btn-secondary disabled:opacity-50">Add deviation</button>
                    </div>
                  )}
                </section>

                {/* Readiness Library */}
                <section className="card" aria-labelledby="rl-h">
                  <h2 id="rl-h" className="text-base font-semibold">From the Readiness Library</h2>
                  <p className="mt-1 text-xs text-ink-soft">Approved templates and evidence you may access. Pulled items are linked, not copied.</p>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {docs.map((d) => {
                      const on = ws.pulled.includes(d.id);
                      return (
                        <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                          <span><span className="font-semibold">{d.title}</span><span className="block text-xs text-ink-soft">{d.businessUnit} · {d.type} · v{d.version}</span></span>
                          {canEdit ? (
                            <button onClick={() => update({ ...ws, pulled: on ? ws.pulled.filter((x) => x !== d.id) : [...ws.pulled, d.id] })} className={on ? "btn-primary px-3 py-1" : "btn-secondary px-3 py-1"}>{on ? "Linked" : "Add"}</button>
                          ) : on ? <span className="text-xs">Linked</span> : null}
                        </li>
                      );
                    })}
                  </ul>
                  <Link href="/library" className="mt-2 inline-block text-sm text-brand underline">Open the Readiness Library</Link>
                </section>
              </div>

              {/* Completion + submission */}
              <section className="card" aria-labelledby="sub-h">
                <h2 id="sub-h" className="text-base font-semibold">Tender completion and submission</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {COMPLETION.map((c, i) => (
                    <li key={c}><label className="flex items-start gap-3 text-sm">
                      <input type="checkbox" className="mt-0.5 h-4 w-4" disabled={!canEdit} checked={ws.completion[i]}
                        onChange={(e) => update({ ...ws, completion: ws.completion.map((v, j) => (j === i ? e.target.checked : v)) })} />{c}
                    </label></li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-ink-soft">SharePoint folder: Tenders / {o.id} · {ws.pulled.length} library item(s) linked · {ws.deviations.length} deviation(s)</p>

                <div className="mt-4 flex flex-col gap-3 rounded-md bg-canvas p-4">
                  {ws.withdrawn ? (
                    <p role="status" className="font-semibold">Bid withdrawn. Reason: {ws.withdrawn.reason}. The record is kept.</p>
                  ) : ws.submitted ? (
                    <p role="status" className="font-semibold text-green-800">Bid submitted {formatDate(ws.submitted.at)} · receipt {ws.submitted.receipt} retained. Status: Pursuit.</p>
                  ) : ws.approval === "approved" ? (
                    <p className="font-semibold text-green-800">Submission approved by {ws.approvedBy}. Ready to submit.</p>
                  ) : ws.approval === "requested" ? (
                    <p className="font-semibold text-amber-900">Submission approval requested. Waiting for the Tender Committee or Business Owner.</p>
                  ) : (
                    <p className="text-sm">{allCompliance && allCompletion && !overBudget ? "All checks complete. Request submission approval." : "Complete the compliance and completion checklists (and stay within budget) to request approval."}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {canEdit && ws.approval === "none" && (
                      <button disabled={!allCompliance || !allCompletion || overBudget} onClick={() => update({ ...ws, approval: "requested", stage: Math.max(ws.stage, 4) })} className="btn-primary disabled:opacity-50">Request submission approval</button>
                    )}
                    {ws.approval === "requested" && canApprove && (
                      <button onClick={() => update({ ...ws, approval: "approved", approvedBy: role!.person })} className="btn-primary">Approve submission</button>
                    )}
                    {ws.approval === "requested" && role?.id === "analyst" && (
                      <button onClick={() => update({ ...ws, approval: "approved", approvedBy: "Sam Rivera (Tender Committee)" })} className="btn-secondary">Demo: simulate committee approval</button>
                    )}
                    {canEdit && ws.approval === "approved" && (
                      <button onClick={() => update({ ...ws, submitted: { at: new Date().toISOString(), receipt: `RCPT-${o.sourceId}-${Math.floor(10000 + Math.random() * 89999)}` }, stage: 5 })} className="btn-primary">Submit bid</button>
                    )}
                    {canEdit && !showWithdraw && <button onClick={() => setShowWithdraw(true)} className="btn-secondary">Withdraw</button>}
                    {ws.submitted && <span className="text-sm text-ink-soft">Record the outcome and hand over in step 13.</span>}
                  </div>

                  {canEdit && showWithdraw && (
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="flex flex-1 flex-col gap-1">
                        <label htmlFor="w-r" className="text-sm font-semibold">Reason for withdrawal (required)</label>
                        <input id="w-r" value={wReason} onChange={(e) => setWReason(e.target.value)} className="rounded-md border border-line px-3 py-2 text-sm" />
                      </div>
                      <button disabled={!wReason.trim()} onClick={() => { update({ ...ws, withdrawn: { reason: wReason.trim() } }); setShowWithdraw(false); }} className="btn-primary disabled:opacity-50">Confirm withdraw</button>
                      <button onClick={() => setShowWithdraw(false)} className="btn-secondary">Cancel</button>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
