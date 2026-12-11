"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { LIBRARY, formatDate } from "@/lib/data";

type Status = "Waiting for owner" | "Owner approved – waiting for IT" | "Granted" | "Declined" | "Expired – removed";
type Req = {
  id: string; docId: string; requester: string; reason: string; level: "Read" | "Edit"; until: string;
  status: Status; ownerBy?: string; ownerAt?: string; ownerNote?: string; itBy?: string; itAt?: string; group?: string; ref?: string; created: string;
};

const KEY = "tmp-access-requests";
const SEED: Req[] = [
  { id: "AR-0007", docId: "DOC-010", requester: "Casey Patel", reason: "Pricing support for a bid", level: "Read", until: "2027-01-07", status: "Granted", ownerBy: "Procurement library owner", ownerAt: "2026-12-07T14:00:00Z", itBy: "Taylor Kim", itAt: "2026-12-07T14:30:00Z", group: "Confidential Content Readers", ref: "AR-0007", created: "2026-12-07T11:00:00Z" },
  { id: "AR-0005", docId: "DOC-022", requester: "Alex Morgan", reason: "Team CVs for a proposal", level: "Read", until: "2026-12-15", status: "Declined", ownerBy: "HR library owner", ownerAt: "2026-12-02T09:00:00Z", ownerNote: "Request CVs through HR instead", created: "2026-12-01T10:00:00Z" },
  { id: "AR-0003", docId: "DOC-011", requester: "Morgan Ellis", reason: "Partner check for a closed bid", level: "Read", until: "2026-11-30", status: "Expired – removed", ownerBy: "Procurement library owner", ownerAt: "2026-11-01T09:00:00Z", itBy: "Taylor Kim", itAt: "2026-11-01T10:00:00Z", group: "Confidential Content Readers", ref: "AR-0003", created: "2026-11-01T08:00:00Z" },
];

const STATUS_STYLE: Record<Status, string> = {
  "Waiting for owner": "bg-amber-100 text-amber-900",
  "Owner approved – waiting for IT": "bg-brand-light text-brand",
  Granted: "bg-green-100 text-green-900",
  Declined: "bg-gray-200 text-gray-800",
  "Expired – removed": "bg-gray-200 text-gray-800",
};
const groupFor = (cls: string) => (cls === "Highly Restricted" ? "Restricted Library Owners (named members)" : cls === "Confidential" ? "Confidential Content Readers" : "Department Readers");
const docOf = (id: string) => LIBRARY.documents.find((d) => d.id === id)!;
const stamp = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

function Access() {
  const params = useSearchParams();
  const { role } = useRole();
  const [reqs, setReqs] = useState<Req[]>([]);
  const [docId, setDocId] = useState(params.get("doc") ?? "");
  const [reason, setReason] = useState("");
  const [level, setLevel] = useState<"Read" | "Edit">("Read");
  const [until, setUntil] = useState("2027-01-31");
  const [error, setError] = useState("");
  const [note, setNote] = useState<Record<string, string>>({});

  useEffect(() => {
    try { const s = sessionStorage.getItem(KEY); setReqs(s ? JSON.parse(s) : SEED); } catch { setReqs(SEED); }
  }, []);
  const save = (next: Req[]) => { setReqs(next); try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {} };

  if (!role) return null;
  const isIT = role.id === "it";
  const isOwner = role.id === "owner";
  const restricted = LIBRARY.documents.filter((d) => ["Confidential", "Highly Restricted", "Internal"].includes(d.classification));
  const mine = reqs.filter((r) => r.requester === role.person);
  const queue = isIT || isOwner ? reqs : mine;

  const submit = () => {
    if (!docId) return setError("Select the document you need.");
    if (reason.trim().length < 5) return setError("Give your business reason.");
    if (!until) return setError("Set how long you need access.");
    const id = `AR-${String(8 + reqs.filter((r) => !SEED.includes(r)).length).padStart(4, "0")}`;
    save([{ id, docId, requester: role.person, reason: reason.trim(), level, until, status: "Waiting for owner", created: new Date().toISOString() }, ...reqs]);
    setReason(""); setError("");
  };
  const setStatus = (id: string, patch: Partial<Req>) => save(reqs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const ownerDecide = (r: Req, ok: boolean, by: string) =>
    setStatus(r.id, { status: ok ? "Owner approved – waiting for IT" : "Declined", ownerBy: by, ownerAt: new Date().toISOString(), ownerNote: note[r.id] || undefined });
  const grant = (r: Req) =>
    setStatus(r.id, { status: "Granted", itBy: role.person, itAt: new Date().toISOString(), group: groupFor(docOf(r.docId).classification), ref: r.id });

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Access requests" subtitle="Request, approve and track access to restricted documents. The owner approves; IT grants and records it." />

      <section className="card" aria-labelledby="flow-h">
        <h2 id="flow-h" className="text-sm font-semibold">How access works</h2>
        <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-5">
          {["You request with a reason", "Document owner approves or declines", "IT adds you to the security group", "Approval reference is recorded", "Temporary access expires automatically"].map((t, i) => (
            <li key={t} className="rounded-md bg-canvas px-3 py-2"><span className="block text-xs font-semibold text-brand">Step {i + 1}</span>{t}</li>
          ))}
        </ol>
      </section>

      {!isIT && (
        <section className="card" aria-labelledby="new-h">
          <h2 id="new-h" className="text-base font-semibold">New request</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="a-doc" className="text-sm font-semibold">Document</label>
              <select id="a-doc" value={docId} onChange={(e) => setDocId(e.target.value)} className="rounded-md border border-line px-3 py-2 text-sm">
                <option value="">Select…</option>
                {restricted.map((d) => <option key={d.id} value={d.id}>{d.id} · {d.businessUnit} · {d.classification}{docId === d.id || params.get("doc") === d.id ? ` · ${d.title}` : ""}</option>)}
              </select>
              {docId && <p className="text-xs text-ink-soft">Owner: {docOf(docId).owner} · Classification: {docOf(docId).classification}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="a-level" className="text-sm font-semibold">Access needed</label>
                <select id="a-level" value={level} onChange={(e) => setLevel(e.target.value as "Read")} className="rounded-md border border-line px-3 py-2 text-sm"><option>Read</option><option>Edit</option></select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="a-until" className="text-sm font-semibold">Until (expiry)</label>
                <input id="a-until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} className="rounded-md border border-line px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="flex flex-col gap-1 md:col-span-2">
              <label htmlFor="a-reason" className="text-sm font-semibold">Business reason (required)</label>
              <textarea id="a-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Need cost data to price the meter replacement bid" className="rounded-md border border-line px-3 py-2 text-sm" />
            </div>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          <div className="mt-3 flex justify-end"><button onClick={submit} className="btn-primary">Submit request</button></div>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="list-h">
        <h2 id="list-h" className="text-base font-semibold">{isIT || isOwner ? "All requests" : "My requests"} ({queue.length})</h2>
        {queue.map((r) => {
          const d = docOf(r.docId);
          return (
            <article key={r.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-ink-soft">{r.id} · requested {stamp(r.created)} by {r.requester}</div>
                  <h3 className="font-semibold">{isIT || isOwner || r.status === "Granted" ? d.title : `${d.id} (${d.businessUnit})`}</h3>
                  <div className="text-xs text-ink-soft">{d.classification} · {r.level} access until {formatDate(r.until)} · reason: {r.reason}</div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span>
              </div>

              <ol className="mt-3 space-y-1 border-l-2 border-line pl-3 text-xs">
                <li>Requested by {r.requester} · {stamp(r.created)}</li>
                {r.ownerAt && <li>{r.status === "Declined" ? "Declined" : "Approved"} by {r.ownerBy} · {stamp(r.ownerAt)}{r.ownerNote ? ` · “${r.ownerNote}”` : ""}</li>}
                {r.itAt && <li>Added to “{r.group}” by {r.itBy} · {stamp(r.itAt)} · approval reference {r.ref}</li>}
                {r.status === "Granted" && <li>Access is removed automatically on {formatDate(r.until)}.</li>}
                {r.status === "Expired – removed" && <li>Expired {formatDate(r.until)} · removed from the group automatically.</li>}
              </ol>

              <div className="mt-3 flex flex-wrap items-end gap-2">
                {r.status === "Waiting for owner" && (isOwner ? (
                  <>
                    <label htmlFor={`n-${r.id}`} className="sr-only">Note</label>
                    <input id={`n-${r.id}`} value={note[r.id] ?? ""} onChange={(e) => setNote({ ...note, [r.id]: e.target.value })} placeholder="Note (optional)" className="rounded-md border border-line px-3 py-1.5 text-sm" />
                    <button onClick={() => ownerDecide(r, true, `${role.person} (owner)`)} className="btn-primary px-3 py-1.5">Approve as owner</button>
                    <button onClick={() => ownerDecide(r, false, `${role.person} (owner)`)} className="btn-secondary px-3 py-1.5">Decline</button>
                  </>
                ) : (
                  <button onClick={() => ownerDecide(r, true, d.owner)} className="btn-secondary px-3 py-1.5">Demo: simulate owner approval</button>
                ))}
                {r.status === "Owner approved – waiting for IT" && (isIT ? (
                  <button onClick={() => grant(r)} className="btn-primary px-3 py-1.5">Grant access (add to “{groupFor(d.classification)}”)</button>
                ) : <span className="text-xs text-ink-soft">Waiting for IT / Security to grant access.</span>)}
                {r.status === "Granted" && r.requester === role.person && <Link href="/library/browse" className="btn-secondary px-3 py-1.5">Open library</Link>}
                {r.status === "Granted" && isIT && (
                  <button onClick={() => setStatus(r.id, { status: "Expired – removed", until: new Date().toISOString().slice(0, 10) })} className="btn-secondary px-3 py-1.5">Remove access now</button>
                )}
              </div>
            </article>
          );
        })}
        {!queue.length && <div className="card text-sm text-ink-soft">No requests yet.</div>}
      </section>
    </div>
  );
}

export default function AccessPage() {
  return (
    <Suspense fallback={<div className="card">Loading…</div>}>
      <Access />
    </Suspense>
  );
}
