"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Money } from "@/components/Money";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { AUDIT, OPPORTUNITIES, formatDate, scoreFor } from "@/lib/data";
import { getDecisions, getSubmitted, liveStatus, saveDecision, type Decision } from "@/lib/demoState";
import { statusLabel, statusGate } from "@/lib/gates";

const CHOICES: { v: Decision["decision"]; label: string; help: string; cls: string }[] = [
  { v: "Go", label: "Bid", help: "Pursue the tender (Gate 3). A bid workspace opens for Gate 4 Mobilization.", cls: "border-green-600 bg-green-50" },
  { v: "Hold", label: "Qualify Further", help: "Close evidence gaps first. Needs an owner and a review date.", cls: "border-orange-500 bg-orange-50" },
  { v: "No-Go", label: "No-Bid", help: "Do not pursue. The record is closed and the rationale kept.", cls: "border-gray-500 bg-gray-50" },
];

export default function CommitteePage() {
  const { role } = useRole();
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [choice, setChoice] = useState<Decision["decision"] | "">("");
  const [conditions, setConditions] = useState("");
  const [reason, setReason] = useState("");
  const [holdOwner, setHoldOwner] = useState("");
  const [reviewDate, setReviewDate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { setSubmitted(getSubmitted()); setDecisions(getDecisions()); }, []);

  const queue = useMemo(
    () => OPPORTUNITIES.filter((o) => liveStatus(o.id, o.status, submitted, {}) === "Committee Review"),
    [submitted],
  );
  const pending = queue.filter((o) => !decisions[o.id]);
  const decidedNow = queue.filter((o) => decisions[o.id]);
  const past = AUDIT.filter((a) => a.action === "Decision");

  useEffect(() => { if (!sel && pending[0]) setSel(pending[0].id); }, [pending, sel]);
  useEffect(() => { setChoice(""); setConditions(""); setReason(""); setHoldOwner(""); setReviewDate(""); setError(""); }, [sel]);

  if (role && !canSee(role.id, "/committee")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Committee queue" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const o = OPPORTUNITIES.find((x) => x.id === sel);
  const sc = o ? scoreFor(o.id) : undefined;
  const canDecide = role?.id === "committee";
  const recorded = o ? decisions[o.id] : undefined;

  const record = () => {
    if (!o || !role) return;
    if (!choice) return setError("Select Bid, Qualify Further or No-Bid.");
    if (!reason.trim()) return setError("Add the reason for this decision.");
    if (choice === "Hold" && (!holdOwner || !reviewDate)) return setError("Qualify Further needs an owner and a review date.");
    const d: Decision = { decision: choice, conditions: conditions.trim(), reason: reason.trim(), holdOwner: holdOwner || undefined, reviewDate: reviewDate || undefined, by: role.person, at: new Date().toISOString() };
    saveDecision(o.id, d);
    setDecisions({ ...decisions, [o.id]: d });
    setError("");
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Committee queue" subtitle="Tenders waiting for a bid / no-bid decision. AI output is advisory; the committee decides." />

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <aside className="flex flex-col gap-5">
          <section className="card p-0" aria-labelledby="pend-h">
            <h2 id="pend-h" className="border-b border-line px-4 py-3 text-sm font-semibold">Waiting for decision ({pending.length})</h2>
            <ul className="divide-y divide-line">
              {pending.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setSel(t.id)} aria-current={t.id === sel} className={`w-full px-4 py-3 text-left text-sm hover:bg-canvas ${t.id === sel ? "bg-brand-light" : ""}`}>
                    <span className="block font-semibold">{t.title}</span>
                    <span className="block text-xs text-ink-soft">{t.id} · score {scoreFor(t.id)?.total ?? "—"} · closes {formatDate(t.closingDateTime)}</span>
                  </button>
                </li>
              ))}
              {!pending.length && <li className="px-4 py-3 text-sm text-ink-soft">Nothing waiting. Bid Managers submit tenders from Analyst review.</li>}
            </ul>
          </section>
          {decidedNow.length > 0 && (
            <section className="card p-0" aria-labelledby="done-h">
              <h2 id="done-h" className="border-b border-line px-4 py-3 text-sm font-semibold">Decided in this session</h2>
              <ul className="divide-y divide-line">
                {decidedNow.map((t) => (
                  <li key={t.id}>
                    <button onClick={() => setSel(t.id)} className={`w-full px-4 py-3 text-left text-sm hover:bg-canvas ${t.id === sel ? "bg-brand-light" : ""}`}>
                      <span className="block font-semibold">{t.title}</span>
                      <span className="block text-xs">{decisions[t.id].decision} · {decisions[t.id].by}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="card" aria-labelledby="past-h">
            <h2 id="past-h" className="text-sm font-semibold">Earlier decisions</h2>
            <ul className="mt-2 space-y-2 text-xs">
              {past.map((a) => <li key={a.id}><b>{a.target}</b>: {a.detail.replace(`${a.target} `, "").replace(/^No-Go\b/, "No-Bid").replace(/^Go\b/, "Bid").replace(/^Hold\b/, "Qualify Further")}<div className="text-ink-soft">{a.actor} · {formatDate(a.at)}</div></li>)}
            </ul>
          </section>
        </aside>

        {o ? (
          <div className="flex flex-col gap-5">
            <section className="card">
              <div className="text-xs text-ink-soft">{o.id} · {o.buyer} · {o.country}</div>
              <h2 className="mt-1 text-lg font-semibold">{o.title}</h2>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
                <div><div className="text-xs text-ink-soft">Fit score</div><b>{sc?.total ?? "—"}</b> / 100</div>
                <div><div className="text-xs text-ink-soft">Routing</div>{sc?.routing ?? "—"}</div>
                <div><div className="text-xs text-ink-soft">Value</div><Money v={o.estimatedValue} cur={o.currency} /></div>
                <div><div className="text-xs text-ink-soft">Closes</div>{formatDate(o.closingDateTime)}</div>
              </div>
              {sc && sc.criteria.length > 0 && (
                <ul className="mt-4 grid gap-2 text-xs sm:grid-cols-3">
                  {sc.criteria.map((c) => (
                    <li key={c.key} className="rounded-md bg-canvas px-3 py-2"><b>{c.criterion}</b>: {c.score}/{c.weight}<div className="text-ink-soft">{c.rationale}</div></li>
                  ))}
                </ul>
              )}
              <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm">Analyst and AI recommendations are advisory. The decision and its reason are recorded under your name.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/screening/report?id=${o.id}`} className="btn-secondary px-3 py-1.5">Open draft report</Link>
                <Link href={`/screening?id=${o.id}`} className="btn-secondary px-3 py-1.5">Open score</Link>
                <a href={o.sourceUrl} target="_blank" rel="noreferrer" className="btn-secondary px-3 py-1.5">Source notice</a>
              </div>
            </section>

            {recorded ? (
              <section role="status" className="card border-2 border-green-600/40 bg-green-50">
                <h2 className="text-base font-semibold">Decision recorded: {statusLabel(recorded.decision)}</h2>
                <dl className="mt-2 grid grid-cols-[130px_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-ink-soft">By</dt><dd>{recorded.by} · {new Date(recorded.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</dd>
                  <dt className="text-ink-soft">Reason</dt><dd>{recorded.reason}</dd>
                  {recorded.conditions && <><dt className="text-ink-soft">Conditions</dt><dd>{recorded.conditions}</dd></>}
                  {recorded.holdOwner && <><dt className="text-ink-soft">Hold owner</dt><dd>{recorded.holdOwner}, review {formatDate(recorded.reviewDate ?? null)}</dd></>}
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href="/tenders" className="btn-secondary">Tender register</Link>
                  {recorded.decision === "Go" && <Link href="/workspaces" className="btn-primary">Bid workspace →</Link>}
                </div>
              </section>
            ) : canDecide ? (
              <section className="card" aria-labelledby="dec-h">
                <h2 id="dec-h" className="text-base font-semibold">Record decision</h2>
                <fieldset className="mt-3">
                  <legend className="sr-only">Decision</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {CHOICES.map((c) => (
                      <label key={c.v} className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 p-4 text-sm ${choice === c.v ? c.cls : "border-line"}`}>
                        <span className="flex items-center gap-2 font-semibold">
                          <input type="radio" name="decision" value={c.v} checked={choice === c.v} onChange={() => setChoice(c.v)} className="h-4 w-4" /> {c.label}
                        </span>
                        <span className="text-xs text-ink-soft">{c.help}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {choice === "Hold" && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="h-owner" className="text-sm font-semibold">Hold owner (required)</label>
                      <select id="h-owner" value={holdOwner} onChange={(e) => setHoldOwner(e.target.value)} className="rounded-md border border-line px-3 py-2 text-sm">
                        <option value="">Select…</option><option>Jordan Lee</option><option>Alex Morgan</option><option>Sam Rivera</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="h-date" className="text-sm font-semibold">Review date (required)</label>
                      <input id="h-date" type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} className="rounded-md border border-line px-3 py-2 text-sm" />
                    </div>
                  </div>
                )}
                <div className="mt-4 flex flex-col gap-1">
                  <label htmlFor="cond" className="text-sm font-semibold">Conditions (optional)</label>
                  <input id="cond" value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="e.g. Confirm local partner before bid" className="rounded-md border border-line px-3 py-2 text-sm" />
                </div>
                <div className="mt-4 flex flex-col gap-1">
                  <label htmlFor="reason" className="text-sm font-semibold">Reason (required)</label>
                  <textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why the committee made this decision" className="rounded-md border border-line px-3 py-2 text-sm" />
                </div>
                {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
                <div className="mt-4 flex justify-end">
                  <button onClick={record} className="btn-primary">Record decision</button>
                </div>
              </section>
            ) : (
              <section className="card text-sm text-ink-soft">Read-only for your role. Only the Functional Leads records decisions.</section>
            )}
          </div>
        ) : (
          <div className="card text-ink-soft">Select a tender from the queue.</div>
        )}
      </div>
    </div>
  );
}
