"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { AUDIT, type AuditEntry } from "@/lib/data";
import { getDecisions } from "@/lib/demoState";
import { getEligibility } from "@/lib/eligibility";
import { decisionLabel } from "@/lib/gates";

type Entry = AuditEntry & { session?: boolean };

/** Events created by demo actions in this browser session, added to the sample log. */
function sessionEvents(): Entry[] {
  const out: Entry[] = [];
  const read = <T,>(k: string): T | null => { try { const v = sessionStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } };
  let n = 1;
  const add = (at: string, actor: string, action: string, detail: string, target: string) => out.push({ id: `S-${String(n++).padStart(4, "0")}`, at, actor, action, detail, target, session: true });

  for (const [id, c] of Object.entries(getEligibility())) {
    const n = (r: string) => c.results.filter((x) => x === r).length;
    add(c.at, c.by, "Eligibility", `${id} eligibility check confirmed at Gate 2 – ${n("Met")} met, ${n("Not met")} not met, ${n("Unknown")} unknown`, id);
  }
  for (const [id, d] of Object.entries(getDecisions())) add(d.at, d.by, "Decision", `${id} ${decisionLabel(d.decision)}${d.gate === 2 ? " at Gate 2 (subcontracting / JV not allowed)" : ""} – ${d.reason}${d.conditions ? ` · conditions: ${d.conditions}` : ""}`, id);

  type Req = { id: string; docId: string; requester: string; status: string; created: string; ownerBy?: string; ownerAt?: string; itBy?: string; itAt?: string; group?: string };
  for (const r of read<Req[]>("tmp-access-requests") ?? []) {
    if (r.id <= "AR-0007") continue; // seeded ones are already in the sample log
    add(r.created, r.requester, "Access request", `Requested access to ${r.docId} (${r.id})`, r.docId);
    if (r.ownerAt) add(r.ownerAt, r.ownerBy ?? "Owner", r.status === "Declined" ? "Access declined" : "Access approval", `${r.status === "Declined" ? "Declined" : "Approved"} ${r.id}`, r.docId);
    if (r.itAt) add(r.itAt, r.itBy ?? "IT", "Access granted", `Added ${r.requester} to ${r.group} (ref ${r.id})`, r.docId);
  }

  type Ver = { version: string; by: string; at: string; note: string };
  for (const v of read<Ver[]>("tmp-config-versions") ?? []) if (!["v1.1", "v1.0", "v0.9"].includes(v.version)) add(v.at, v.by, "Configuration", `Rules ${v.version} approved – ${v.note}`, "Configuration");
  type FxVer = { version: string; by: string; at: string; note: string; rates: { code: string; perUsd: number }[] };
  for (const v of read<FxVer[]>("tmp-fx-versions") ?? []) if (v.version !== "v1") add(v.at, v.by, "Configuration", `Exchange rates ${v.version} approved – ${v.note} (${v.rates.filter((r) => r.code !== "USD").map((r) => `${r.code} ${r.perUsd}`).join(", ")} per USD)`, "Configuration");

  for (let i = 0; i < sessionStorage.length; i++) {
    const k = sessionStorage.key(i)!;
    if (!k.startsWith("tmp-workspace-")) continue;
    const id = k.replace("tmp-workspace-", "");
    const w = read<{ submitted?: { at: string; receipt: string }; outcome?: { result: string; date: string; by: string }; handover?: { at: string; by: string; file: string }; withdrawn?: { reason: string } }>(k);
    if (!w) continue;
    if (w.submitted && w.submitted.at > "2026-12-06") add(w.submitted.at, "Alex Morgan", "Submission", `${id} submitted – receipt ${w.submitted.receipt}`, id);
    if (w.outcome) add(w.outcome.date, w.outcome.by, "Outcome", `${id} ${w.outcome.result}`, id);
    if (w.handover) add(w.handover.at, w.handover.by, "Handover", `${id} handover file ${w.handover.file} exported for SENSEI`, id);
  }
  return out;
}

export default function AuditPage() {
  const { role } = useRole();
  const [extra, setExtra] = useState<Entry[]>([]);
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => { setExtra(sessionEvents()); }, []);

  const all = useMemo<Entry[]>(() => [...extra, ...AUDIT].sort((a, b) => b.at.localeCompare(a.at)), [extra]);
  const rows = useMemo(() => all.filter((e) =>
    (!actor || e.actor === actor) && (!action || e.action === action) &&
    (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to) &&
    (!q.trim() || [e.detail, e.target, e.actor].join(" ").toLowerCase().includes(q.trim().toLowerCase())),
  ), [all, actor, action, from, to, q]);

  if (role && !canSee(role.id, "/audit")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Audit trail" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const actors = Array.from(new Set(all.map((e) => e.actor))).sort();
  const actions = Array.from(new Set(all.map((e) => e.action))).sort();

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [["ID", "Time (UTC)", "Actor", "Action", "Detail", "Target"], ...rows.map((e) => [e.id, e.at, e.actor, e.action, e.detail, e.target])].map((r) => r.map(esc).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "audit-trail.csv"; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Audit trail" subtitle="Who did what and when: retrieval, extraction, scoring, edits, decisions, access changes and writes." />

      <div className="rounded-lg border border-line bg-white px-4 py-3 text-sm">
        The log is append-only: entries can’t be edited or deleted, including by administrators. {extra.length > 0 && <>It includes <b>{extra.length}</b> event(s) from your demo actions in this session.</>}
      </div>

      <div className="card flex flex-wrap items-end gap-4">
        <div className="flex min-w-[200px] flex-1 flex-col gap-1">
          <label htmlFor="au-q" className="text-sm font-semibold">Search</label>
          <input id="au-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tender ID, document, detail" className="rounded-md border border-line px-3 py-2" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="au-a" className="text-sm font-semibold">User</label>
          <select id="au-a" value={actor} onChange={(e) => setActor(e.target.value)} className="rounded-md border border-line px-3 py-2"><option value="">All</option>{actors.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="au-t" className="text-sm font-semibold">Action</label>
          <select id="au-t" value={action} onChange={(e) => setAction(e.target.value)} className="rounded-md border border-line px-3 py-2"><option value="">All</option>{actions.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="au-f" className="text-sm font-semibold">From</label>
          <input id="au-f" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-line px-3 py-2" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="au-to" className="text-sm font-semibold">To</label>
          <input id="au-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-line px-3 py-2" />
        </div>
        <span className="pb-2 text-sm text-ink-soft">{rows.length} of {all.length}</span>
        <button onClick={exportCsv} className="btn-primary">Export to CSV</button>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className=" text-xs text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3" style={{ width: "16%" }}>Time</th>
              <th scope="col" className="px-4 py-3" style={{ width: "16%" }}>User</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Action</th>
              <th scope="col" className="px-4 py-3" style={{ width: "40%" }}>Detail</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((e) => (
              <tr key={e.id} className="align-top">
                <td className="px-4 py-3 whitespace-nowrap">{new Date(e.at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="px-4 py-3">{e.actor}</td>
                <td className="px-4 py-3"><span className="inline-block whitespace-nowrap rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold">{e.action}</span>{e.session && <span className="ml-1 mt-1 inline-block whitespace-nowrap rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">this session</span>}</td>
                <td className="px-4 py-3">{e.detail}</td>
                <td className="px-4 py-3 font-mono text-xs">{e.target}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-soft">No entries match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
