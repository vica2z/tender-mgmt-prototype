"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { FormHeader, FormTabs, Tab } from "@/components/ModelForm";
import { Money } from "@/components/Money";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { LIBRARY, OPPORTUNITIES, canSeeDoc, formatDate } from "@/lib/data";
import { fxLabel, normCur, toUsd, usdText, useFx } from "@/lib/fx";
import { getDecisions, getSubmitted, liveStatus } from "@/lib/demoState";

import { GATES, WS_GATES } from "@/lib/gates";
const STAGES = WS_GATES.map((g) => `Gate ${g.n} – ${g.short}`);

const COMPLIANCE = [
  "All mandatory eligibility documents attached",
  "Technical proposal answers every evaluation criterion",
  "Pricing schedule completed in the buyer’s format",
  "Bid security / guarantee arranged",
  "Partner and subcontractor agreements signed",
  "Risk review completed and accepted",
];
// Gate 4 checklist built from field 22 (required documents): who usually prepares each item and
// which Readiness Library record helps. A link never grants access; restricted records need a request.
const DOC_HELP: { test: RegExp; owner: string; lib?: string }[] = [
  { test: /price|pricing|financial|quotation|bill of quantities/i, owner: "Morgan Ellis (pricing)", lib: "DOC-028" },
  { test: /bid security|bid-securing/i, owner: "Sam Rivera (governance)", lib: "DOC-012" },
  { test: /registration|company profile/i, owner: "Governance & Admin", lib: "DOC-001" },
  { test: /similar (contracts|assignments|work)|references/i, owner: "Alex Morgan", lib: "DOC-027" },
  { test: /cv|key staff/i, owner: "HR", lib: "DOC-022" },
  { test: /technical|method|compliance sheet|specification/i, owner: "Energy Solutions" },
  { test: /manufacturer/i, owner: "Procurement", lib: "DOC-011" },
  { test: /submission form|bid form|expression of interest|letter/i, owner: "Alex Morgan" },
];
const docHelp = (d: string) => DOC_HELP.find((h) => h.test.test(d));

const COMPLETION = ["Final read-through done", "Signatures and stamps in place", "File names and formats match the instructions", "Upload tested on the buyer’s portal"];

const RACI = [
  { task: "Technical proposal", r: "Alex Morgan", a: "Jordan Lee", c: "Energy Solutions", i: "Functional Leads" },
  { task: "Pricing and budget", r: "Morgan Ellis", a: "Jordan Lee", c: "Procurement", i: "Functional Leads" },
  { task: "Compliance and legal", r: "Alex Morgan", a: "Sam Rivera", c: "Governance & Admin", i: "Framework Owner (ETP)" },
  { task: "Submission", r: "Alex Morgan", a: "Sam Rivera", c: "ITM / FM-CP&T", i: "All" },
];

type WS = {
  stage: number;
  compliance: boolean[];
  /** Ticks for the required documents (field 22), in the tender's order. */
  docs?: boolean[];
  completion: boolean[];
  deviations: { item: string; reason: string }[];
  budget: { estimate: number; approved: number };
  pulled: string[];
  approval: "none" | "requested" | "approved";
  approvedBy?: string;
  submitted?: { at: string; receipt: string };
  withdrawn?: { reason: string };
  outcome?: { result: "Won" | "Lost" | "Cancelled"; date: string; notes: string; by: string };
  lessons?: { text: string; pushed: boolean }[];
  handover?: { at: string; by: string; file: string };
  closed?: { at: string };
  senseiUpdate?: { at: string };
};

const fresh = (): WS => ({
  stage: 0, compliance: COMPLIANCE.map(() => false), completion: COMPLETION.map(() => false), deviations: [],
  budget: { estimate: 37, approved: 40 }, pulled: [], approval: "none",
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
      ? { ...fresh(), stage: 4, compliance: COMPLIANCE.map(() => true), docs: (o.requiredDocuments ?? []).map(() => true), completion: COMPLETION.map(() => true), approval: "approved", approvedBy: "Sam Rivera", submitted: { at: "2026-12-05T16:00:00Z", receipt: "RCPT-WB-55821" } }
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
  const reqDocs = o?.requiredDocuments ?? [];
  const docTicks = reqDocs.map((_, i) => ws.docs?.[i] ?? !!ws.submitted); // a bid already submitted had its documents ready
  const allDocs = reqDocs.length > 0 && docTicks.every(Boolean);
  const allCompliance = ws.compliance.every(Boolean) && allDocs;
  const allCompletion = ws.completion.every(Boolean);
  const overBudget = ws.budget.estimate > ws.budget.approved;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Bid workspaces" subtitle="Prepare and submit the bid for each approved tender." />

      {!ids.length ? (
        <div className="card text-ink-soft">No approved tenders yet. Functional Leads record a Bid decision (Gate 3) in the Committee queue.</div>
      ) : (
        <>
          <div className="card flex flex-wrap items-end gap-4">
            <div className="flex min-w-[280px] flex-1 flex-col gap-1">
              <label htmlFor="ws" className="text-sm font-semibold">Workspace</label>
              <select id="ws" value={sel ?? ""} onChange={(e) => setSel(e.target.value)} className="rounded-md border border-line px-3 py-2">
                {ids.map((i) => { const t = OPPORTUNITIES.find((x) => x.id === i)!; return <option key={i} value={i}>{t.id} – {t.title}</option>; })}
              </select>
            </div>
            {o && <div className="text-sm"><div className="text-xs text-ink-soft">Closes</div><b>{formatDate(o.closingDateTime)}</b> · <Money v={o.estimatedValue} cur={o.currency} inline /></div>}
          </div>

          {o && (
            <>
              <FormHeader
                entity="Bid workspace"
                title={`${o.id} – ${o.title}`}
                fields={[
                  { label: "Current stage", value: ws.withdrawn ? "Withdrawn" : STAGES[ws.stage] ?? "Closed" },
                  { label: "Submission approval", value: ws.approval === "approved" ? "Approved" : ws.approval === "requested" ? "Requested" : "Not requested" },
                  { label: "Submitted", value: ws.submitted ? "Yes" : "No" },
                  { label: "Estimated value", value: <Money v={o.estimatedValue} cur={o.currency} inline /> },
                ]}
              />
              {/* Stage tracker */}
              <section className="card" aria-labelledby="stage-h">
                <h2 id="stage-h" className="text-base font-semibold">Tender gates (EPC Readiness Framework)</h2>
                <p className="text-xs text-ink-soft">Gates 1–3 were completed before this workspace opened. Gates 4–9 run here.</p>
                <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
                  {GATES.map((g, i) => {
                    const w = i - 3;
                    const state = i < 3 || w < ws.stage ? "done" : w === ws.stage ? "current" : "todo";
                    return (
                      <li key={g.n} title={`${g.name} · Owner: ${g.owner} · Output: ${g.output}`} className={`rounded-md border px-2 py-2 text-xs ${state === "done" ? "border-green-600 bg-green-50" : state === "current" ? "border-brand bg-brand-light font-semibold" : "border-line"}`}>
                        <span className="block text-[11px] text-ink-soft">Gate {g.n}{state === "done" ? " · done" : state === "current" ? " · current" : ""}</span>{g.short}
                      </li>
                    );
                  })}
                </ol>
                {ws.stage < WS_GATES.length && !ws.withdrawn && (
                  <p className="mt-2 text-xs text-ink-soft"><b>{WS_GATES[ws.stage].name}</b> · owner: {WS_GATES[ws.stage].owner} · output: {WS_GATES[ws.stage].output} · decision: {WS_GATES[ws.stage].decision}</p>
                )}
                {canEdit && ws.stage < 3 && (
                  <button onClick={() => update({ ...ws, stage: ws.stage + 1 })} className="btn-secondary mt-3">Mark “{STAGES[ws.stage]}” done</button>
                )}
              </section>

              <FormTabs label="Bid workspace form" initial={ws.submitted && !ws.withdrawn ? "out" : undefined}>
              <Tab id="comp" label="Compliance & budget">
              <section className="card mb-5 p-0" aria-labelledby="docs-h">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
                  <h2 id="docs-h" className="text-base font-semibold">Required documents (Gate 4 compliance checklist)</h2>
                  <span className="text-xs text-ink-soft">Built automatically from field 22 of the AI extraction · {docTicks.filter(Boolean).length} of {reqDocs.length} ready</span>
                </div>
                {reqDocs.length === 0 ? (
                  <p className="px-5 py-4 text-sm font-semibold text-[#8A3707]">The tender’s required documents are “Not stated”. Add them in the AI extraction (field 22) to build this checklist.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm" data-nosort>
                      <thead className="text-xs text-ink-soft">
                        <tr>
                          <th scope="col" className="px-5 py-2" style={{ width: "8%" }}>Ready</th>
                          <th scope="col" className="px-5 py-2" style={{ width: "40%" }}>Document the bid must include</th>
                          <th scope="col" className="px-5 py-2" style={{ width: "22%" }}>Usually prepared by</th>
                          <th scope="col" className="px-5 py-2">Help from the Readiness Library</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {reqDocs.map((d, i) => {
                          const h = docHelp(d);
                          const libDoc = h?.lib ? LIBRARY.documents.find((x) => x.id === h.lib) : undefined;
                          const visible = libDoc && role ? canSeeDoc(role.id, libDoc) : false;
                          return (
                            <tr key={d} className="align-top">
                              <td className="px-5 py-2.5">
                                <input type="checkbox" aria-label={`${d} ready`} className="h-4 w-4" disabled={!canEdit} checked={docTicks[i]}
                                  onChange={(e) => update({ ...ws, docs: docTicks.map((v, j) => (j === i ? e.target.checked : v)) })} />
                              </td>
                              <th scope="row" className="px-5 py-2.5 text-left font-normal">
                                {d}
                                {/bid security|bid-securing/i.test(d) && o?.bidSecurity && <span className="block text-xs text-ink-soft">Tender asks for: {o.bidSecurity} (field 21)</span>}
                              </th>
                              <td className="px-5 py-2.5 text-ink-soft">{h?.owner ?? "Bid Manager"}</td>
                              <td className="px-5 py-2.5">
                                {libDoc ? (visible
                                  ? <Link href="/library/browse" className="text-brand underline">{libDoc.title}</Link>
                                  : <span className="text-ink-soft">{libDoc.classification} record · <Link href="/access" className="text-brand underline">request access</Link></span>)
                                  : <span className="text-ink-soft">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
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
                    {overBudget ? `Over budget by USD ${(ws.budget.estimate - ws.budget.approved).toLocaleString("en-US")}. Needs Framework Owner (ETP) approval.` : "Within the approved bid budget."}
                  </p>
                  <p className="mt-2 text-xs text-ink-soft">Financial template: pricing schedule from the Readiness Library (Procurement).</p>
                </section>
              </div>

              </Tab>
              <Tab id="raci" label="RACI">
              {/* RACI */}
              <section className="card p-0" aria-labelledby="raci-h">
                <h2 id="raci-h" className="border-b border-line px-5 py-3 text-base font-semibold">RACI</h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="text-xs text-ink-soft">
                      <tr><th scope="col" className="px-5 py-2" style={{ width: "28%" }}>Task</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Responsible</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Accountable</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Consulted</th><th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Informed</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {RACI.map((r) => <tr key={r.task}><th scope="row" className="px-5 py-2 text-left font-semibold">{r.task}</th><td className="px-5 py-2">{r.r}</td><td className="px-5 py-2">{r.a}</td><td className="px-5 py-2">{r.c}</td><td className="px-5 py-2">{r.i}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </section>

              </Tab>
              <Tab id="dev" label="Deviations & library">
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

              </Tab>
              <Tab id="sub" label="Submission">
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
                    <p className="font-semibold text-amber-900">Submission approval requested. Waiting for the Functional Leads or Framework Owner (ETP).</p>
                  ) : (
                    <p className="text-sm">{allCompliance && allCompletion && !overBudget ? "All checks complete. Request the Gate 6 ORCA review and management endorsement (BIR)." : "Tick every required document, the compliance and completion checklists (and stay within budget) to request approval."}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {canEdit && ws.approval === "none" && (
                      <button disabled={!allCompliance || !allCompletion || overBudget} onClick={() => update({ ...ws, approval: "requested", stage: Math.max(ws.stage, 3) })} className="btn-primary disabled:opacity-50">Request submission approval</button>
                    )}
                    {ws.approval === "requested" && canApprove && (
                      <button onClick={() => update({ ...ws, approval: "approved", approvedBy: role!.person })} className="btn-primary">Approve submission</button>
                    )}
                    {ws.approval === "requested" && role?.id === "analyst" && (
                      <button onClick={() => update({ ...ws, approval: "approved", approvedBy: "Sam Rivera (Functional Leads)" })} className="btn-secondary">Demo: simulate ORCA sign-off and management endorsement</button>
                    )}
                    {canEdit && ws.approval === "approved" && (
                      <button onClick={() => update({ ...ws, submitted: { at: new Date().toISOString(), receipt: `RCPT-${o.sourceId}-${Math.floor(10000 + Math.random() * 89999)}` }, stage: 4 })} className="btn-primary">Submit bid</button>
                    )}
                    {canEdit && !showWithdraw && <button onClick={() => setShowWithdraw(true)} className="btn-secondary">Withdraw</button>}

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

              </Tab>
              <Tab id="out" label="Outcome & handover">
                {ws.submitted && !ws.withdrawn ? (
                  <OutcomePanel o={o} ws={ws} update={update} canEdit={role?.id === "analyst"} person={role?.person ?? ""} />
                ) : (
                  <div className="card text-sm text-ink-soft">{ws.withdrawn ? "This bid was withdrawn. No outcome is recorded." : "Available after the bid is submitted. Record the result, lessons learned and the closing report here."}</div>
                )}
              </Tab>
              </FormTabs>
            </>
          )}
        </>
      )}
    </div>
  );
}


/* ---------- Outcome, close-out and handover (step 13) ---------- */
const HANDOVER_CHECKS = ["Signed contract or award letter attached", "Final priced BOQ and scope attached", "Key client contacts confirmed", "Risks and commitments from the bid listed", "Project manager nominated"];
const SENSEI_UPDATE = [
  { field: "Project status", value: "Mobilising" },
  { field: "Project manager", value: "Assigned (P3MO)" },
  { field: "Next milestone", value: "Kick-off meeting – 15 Jan 2027" },
  { field: "Budget spent", value: "0%" },
];

function OutcomePanel({ o, ws, update, canEdit, person }: { o: (typeof OPPORTUNITIES)[number]; ws: WS; update: (w: WS) => void; canEdit: boolean; person: string }) {
  const fx = useFx();
  const [result, setResult] = useState<"" | "Won" | "Lost" | "Cancelled">("");
  const [notes, setNotes] = useState("");
  const [lesson, setLesson] = useState("");
  const [checks, setChecks] = useState<boolean[]>(HANDOVER_CHECKS.map(() => false));

  const exportHandover = () => {
    const rows = [
      ["Field", "Value"],
      ["Tender ID", o.id], ["Title", o.title], ["Client", o.buyer], ["Country", o.country],
      ["Contract value", o.estimatedValue == null ? "Not stated" : `${o.currency} ${o.estimatedValue}`],
      ["Contract value (USD, for reports)", o.estimatedValue == null ? "Not stated"
        : normCur(o.currency) === "USD" ? `USD ${o.estimatedValue}`
        : (() => { const u = toUsd(o.estimatedValue, o.currency, fx); return u == null ? `No FSMPC rate for ${normCur(o.currency)}` : `${usdText(u)} (${fxLabel(fx)})`; })()],
      ["Award date", ws.outcome?.date ?? ""], ["Receipt", ws.submitted?.receipt ?? ""],
      ["Deviations", String(ws.deviations.length)], ["Handed over by", person],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const file = `SENSEI-handover-${o.id}.csv`;
    a.download = file; a.click(); URL.revokeObjectURL(a.href);
    update({ ...ws, handover: { at: new Date().toISOString(), by: person, file } });
  };

  return (
    <>
      <section className="card" aria-labelledby="out-h">
        <h2 id="out-h" className="text-base font-semibold">Outcome</h2>
        {ws.outcome ? (
          <p role="status" className={`mt-2 rounded-md px-3 py-2 text-sm font-semibold ${ws.outcome.result === "Won" ? "bg-green-50 text-green-900" : "bg-gray-100"}`}>
            {ws.outcome.result} · recorded {formatDate(ws.outcome.date)} by {ws.outcome.by}{ws.outcome.notes ? ` · ${ws.outcome.notes}` : ""}
          </p>
        ) : canEdit ? (
          <div className="mt-3 flex flex-col gap-3">
            <fieldset>
              <legend className="text-sm font-semibold">Result</legend>
              <div className="mt-2 flex flex-wrap gap-4 text-sm">
                {(["Won", "Lost", "Cancelled"] as const).map((r) => (
                  <label key={r} className="flex items-center gap-2"><input type="radio" name="result" checked={result === r} onChange={() => setResult(r)} className="h-4 w-4" />{r}</label>
                ))}
              </div>
            </fieldset>
            <label htmlFor="o-notes" className="text-sm font-semibold">Debrief notes</label>
            <textarea id="o-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Won on technical score; price ranked second" className="rounded-md border border-line px-3 py-2 text-sm" />
            <div><button disabled={!result} onClick={() => update({ ...ws, outcome: { result: result as "Won", date: new Date().toISOString(), notes: notes.trim(), by: person }, stage: 5 })} className="btn-primary disabled:opacity-50">Record outcome</button></div>
          </div>
        ) : <p className="mt-2 text-sm text-ink-soft">Waiting for the Bid Manager to record the outcome.</p>}
      </section>

      {ws.outcome && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="card" aria-labelledby="les-h">
            <h2 id="les-h" className="text-base font-semibold">Lessons learned</h2>
            <ul className="mt-2 divide-y divide-line text-sm">
              {(ws.lessons ?? []).map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-2 py-2">
                  <span>{l.text}</span>
                  {l.pushed ? <span className="text-xs text-green-800">Sent to KM library</span>
                    : canEdit && <button onClick={() => update({ ...ws, lessons: (ws.lessons ?? []).map((x, j) => (j === i ? { ...x, pushed: true } : x)) })} className="btn-secondary px-3 py-1">Send to KM library</button>}
                </li>
              ))}
              {!(ws.lessons ?? []).length && <li className="py-2 text-ink-soft">No lessons captured yet.</li>}
            </ul>
            {canEdit && (
              <div className="mt-3 flex gap-2">
                <label htmlFor="les" className="sr-only">Lesson</label>
                <input id="les" value={lesson} onChange={(e) => setLesson(e.target.value)} placeholder="e.g. Start partner agreements earlier" className="flex-1 rounded-md border border-line px-3 py-2 text-sm" />
                <button disabled={!lesson.trim()} onClick={() => { update({ ...ws, lessons: [...(ws.lessons ?? []), { text: lesson.trim(), pushed: false }] }); setLesson(""); }} className="btn-secondary disabled:opacity-50">Add</button>
              </div>
            )}
            <p className="mt-2 text-xs text-ink-soft">Curated lessons go to the KM “Lessons learned register” in the Readiness Library after owner review.</p>
          </section>

          <section className="card" aria-labelledby="close-h">
            <h2 id="close-h" className="text-base font-semibold">Closing report</h2>
            <dl className="mt-2 grid grid-cols-[150px_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-ink-soft">Tender</dt><dd>{o.id} – {o.title}</dd>
              <dt className="text-ink-soft">Result</dt><dd>{ws.outcome.result}</dd>
              <dt className="text-ink-soft">Submitted</dt><dd>{formatDate(ws.submitted!.at)} · {ws.submitted!.receipt}</dd>
              <dt className="text-ink-soft">Bid cost</dt><dd>USD {ws.budget.estimate.toLocaleString("en-US")} of {ws.budget.approved.toLocaleString("en-US")}</dd>
              <dt className="text-ink-soft">Deviations</dt><dd>{ws.deviations.length}</dd>
              <dt className="text-ink-soft">Lessons</dt><dd>{(ws.lessons ?? []).length}</dd>
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => window.print()} className="btn-secondary">Export closing report (PDF)</button>
              {canEdit && !ws.closed && (ws.outcome.result !== "Won" || ws.handover) && (
                <button onClick={() => update({ ...ws, closed: { at: new Date().toISOString() }, stage: 6 })} className="btn-primary">Close out and archive</button>
              )}
            </div>
            {ws.closed && <p role="status" className="mt-2 text-sm font-semibold text-green-800">Closed out {formatDate(ws.closed.at)}. Archive retained.</p>}
          </section>
        </div>
      )}

      {ws.outcome?.result === "Won" && (
        <section className="card" aria-labelledby="ho-h">
          <h2 id="ho-h" className="text-base font-semibold">Handover to SENSEI / P3MO</h2>
          <p className="mt-1 rounded-md bg-amber-50 px-3 py-2 text-sm">
            SENSEI has no API. Handover uses a scheduled file exchange: we export a handover file for SENSEI, and SENSEI’s project updates come back as an import file through a SharePoint folder (Power Automate, daily).
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {HANDOVER_CHECKS.map((c, i) => (
              <li key={c}><label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4" disabled={!canEdit || !!ws.handover} checked={!!ws.handover || checks[i]} onChange={(e) => setChecks(checks.map((v, j) => (j === i ? e.target.checked : v)))} />{c}
              </label></li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {ws.handover ? (
              <p role="status" className="text-sm font-semibold text-green-800">Handover file {ws.handover.file} exported by {ws.handover.by} · {formatDate(ws.handover.at)}. P3MO notified.</p>
            ) : canEdit ? (
              <button disabled={!checks.every(Boolean)} onClick={exportHandover} className="btn-primary disabled:opacity-50">Export handover file for SENSEI</button>
            ) : <span className="text-sm text-ink-soft">The Bid Manager completes the handover.</span>}
          </div>

          {ws.handover && (
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="text-sm font-semibold">Project updates coming back from SENSEI</h3>
              {ws.senseiUpdate ? (
                <table className="mt-2 w-full max-w-lg text-left text-sm">
                  <tbody className="divide-y divide-line">
                    {SENSEI_UPDATE.map((u) => <tr key={u.field}><th scope="row" className="py-1.5 pr-4 font-normal text-ink-soft">{u.field}</th><td className="py-1.5">{u.value}</td></tr>)}
                  </tbody>
                  <caption className="caption-bottom pt-2 text-left text-xs text-ink-soft">Imported {formatDate(ws.senseiUpdate.at)} from the SENSEI export file (sample).</caption>
                </table>
              ) : (
                <button onClick={() => update({ ...ws, senseiUpdate: { at: new Date().toISOString() } })} className="btn-secondary mt-2">Demo: import latest SENSEI update file</button>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
