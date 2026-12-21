"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Money } from "@/components/Money";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { OPPORTUNITIES, fieldLabel, formatDate, scoreFor, sourceById } from "@/lib/data";

const SUBMIT_KEY = "tmp-submitted-to-committee";
const QUEUE = OPPORTUNITIES.filter((o) => ["Screened", "Analyst Review"].includes(o.status));

const CHECKS = [
  { key: "fields", label: "Checked every extracted field against its evidence" },
  { key: "missing", label: "Resolved or flagged all “Not stated” fields" },
  { key: "gates", label: "Confirmed the mandatory gates are correct" },
  { key: "score", label: "Reviewed the score rationale for each criterion" },
  { key: "dup", label: "Confirmed this is not a duplicate of another tender" },
  { key: "report", label: "Reviewed and edited the draft report" },
];

function Review() {
  const params = useSearchParams();
  const router = useRouter();
  const { role } = useRole();
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [assess, setAssess] = useState("");
  const [owner, setOwner] = useState("Alex Morgan");
  const [returned, setReturned] = useState(false);

  useEffect(() => { try { setSubmitted(JSON.parse(sessionStorage.getItem(SUBMIT_KEY) || "[]")); } catch {} }, []);

  const id = params.get("id") ?? QUEUE[0]?.id;
  const o = OPPORTUNITIES.find((x) => x.id === id);
  useEffect(() => { setChecked({}); setAssess(""); setReturned(false); }, [id]);

  if (role && !canSee(role.id, "/tenders")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Analyst review" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }
  if (!o) return <div className="card">No tenders waiting for review.</div>;

  const sc = scoreFor(o.id);
  const isAnalyst = role?.id === "analyst";
  const done = submitted.includes(o.id);
  const allChecked = CHECKS.every((c) => checked[c.key]);
  const blocked = sc?.total == null; // a mandatory gate failed (e.g. field 23 subcontracting / JV)
  const ready = allChecked && assess.trim().length >= 10 && !blocked;

  const submit = () => {
    const next = Array.from(new Set([...submitted, o.id]));
    try { sessionStorage.setItem(SUBMIT_KEY, JSON.stringify(next)); } catch {}
    setSubmitted(next);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Analyst review" subtitle="Validate the AI output, assess the evidence and submit the tender to the Functional Leads." />

      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <aside className="card p-0" aria-labelledby="q-h">
          <h2 id="q-h" className="border-b border-line px-4 py-3 text-sm font-semibold">Review queue ({QUEUE.length})</h2>
          <ul className="divide-y divide-line">
            {QUEUE.map((t) => {
              const isDone = submitted.includes(t.id);
              return (
                <li key={t.id}>
                  <button onClick={() => router.push(`/tenders/review?id=${t.id}`)} aria-current={t.id === o.id}
                    className={`w-full px-4 py-3 text-left text-sm hover:bg-canvas ${t.id === o.id ? "bg-brand-light" : ""}`}>
                    <span className="block font-semibold">{t.title}</span>
                    <span className="block text-xs text-ink-soft">{t.id} · closes {formatDate(t.closingDateTime)}</span>
                    <span className="mt-1 block text-xs">{isDone ? "Submitted to committee" : t.status}{t.ai.needsReview ? " · needs review" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="flex flex-col gap-5">
          <section className="card">
            <div className="text-xs text-ink-soft">{o.id} · {sourceById(o.sourceId)?.organisation}</div>
            <h2 className="mt-1 text-lg font-semibold">{o.title}</h2>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
              <div><div className="text-xs text-ink-soft">Buyer</div>{o.buyer}</div>
              <div><div className="text-xs text-ink-soft">Closes</div>{formatDate(o.closingDateTime)}</div>
              <div><div className="text-xs text-ink-soft">Value</div><Money v={o.estimatedValue} cur={o.currency} /></div>
              <div><div className="text-xs text-ink-soft">Score / routing</div>{sc?.total ?? "—"} · {sc?.routing ?? "Not scored"}</div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/discovery/detail?id=${o.id}`} className="btn-secondary px-3 py-1.5">Open extraction</Link>
              <Link href={`/screening?id=${o.id}`} className="btn-secondary px-3 py-1.5">Open score</Link>
              <Link href={`/screening/report?id=${o.id}`} className="btn-secondary px-3 py-1.5">Open draft report</Link>
              <a href={o.sourceUrl} target="_blank" rel="noreferrer" className="btn-secondary px-3 py-1.5">Source notice</a>
            </div>
          </section>

          {(o.missingFields.length > 0 || o.ai.needsReview || o.duplicateOf) && (
            <section className="card border border-amber-300 bg-amber-50 text-sm">
              <h2 className="font-semibold">Flags to resolve</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {o.ai.needsReview && <li>AI confidence {Math.round(o.ai.confidence * 100)}%: routed to human review.</li>}
                {o.missingFields.map((f) => <li key={f}>{fieldLabel(f)} is not stated in the notice.</li>)}
                {o.duplicateOf && <li>Possible duplicate of {o.duplicateOf}.</li>}
              </ul>
            </section>
          )}

          <section className="card" aria-labelledby="chk-h">
            <h2 id="chk-h" className="text-base font-semibold">Review checklist</h2>
            <ul className="mt-3 space-y-2">
              {CHECKS.map((c) => (
                <li key={c.key}>
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" className="mt-0.5 h-4 w-4" disabled={!isAnalyst || done}
                      checked={done || !!checked[c.key]} onChange={(e) => setChecked({ ...checked, [c.key]: e.target.checked })} />
                    {c.label}
                  </label>
                </li>
              ))}
            </ul>

            <div className="mt-5 grid gap-4 md:grid-cols-[1fr_220px]">
              <div className="flex flex-col gap-1">
                <label htmlFor="assess" className="text-sm font-semibold">Analyst assessment (required)</label>
                <textarea id="assess" rows={4} value={assess} onChange={(e) => setAssess(e.target.value)} disabled={!isAnalyst || done}
                  placeholder="e.g. Good fit for our solar team. Need a local partner and confirmation of the clarification deadline."
                  className="rounded-md border border-line px-3 py-2 text-sm" />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="owner" className="text-sm font-semibold">Tender owner</label>
                <select id="owner" value={owner} onChange={(e) => setOwner(e.target.value)} disabled={!isAnalyst || done} className="rounded-md border border-line px-3 py-2 text-sm">
                  <option>Alex Morgan</option><option>Morgan Ellis</option>
                </select>
              </div>
            </div>
          </section>

          <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {done ? (
              <p role="status" className="font-semibold text-green-800">Submitted to the Functional Leads by {role?.person ?? "the analyst"}. Status: Committee Review.</p>
            ) : returned ? (
              <p role="status" className="font-semibold text-amber-900">Marked “Needs more information”. The tender stays in Analyst Review.</p>
            ) : blocked ? (
              <p className="text-sm font-semibold text-red-800">A mandatory gate failed, so this tender can’t go to the Functional Leads. Open “Open score” (Screening & scoring) to confirm No-Bid at Gate 2, or ask the Framework Owner (ETP) for an override.</p>
            ) : isAnalyst ? (
              <p className="text-sm text-ink-soft">{ready ? "Ready to submit." : "Tick every check and write your assessment to submit."}</p>
            ) : (
              <p className="text-sm text-ink-soft">Read-only for your role. Bid Managers complete reviews.</p>
            )}
            {isAnalyst && !done && (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setReturned(true)} className="btn-secondary">Needs more information</button>
                <button onClick={submit} disabled={!ready} className="btn-primary disabled:opacity-50">Submit to committee</button>
              </div>
            )}
            {done && <Link href="/tenders" className="btn-primary">Tender register →</Link>}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function AnalystReviewPage() {
  return (
    <Suspense fallback={<div className="card">Loading…</div>}>
      <Review />
    </Suspense>
  );
}
