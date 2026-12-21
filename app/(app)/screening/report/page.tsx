"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { SCORES, THRESHOLDS, formatDate, formatMoney, opportunityById, sourceById, fieldLabel } from "@/lib/data";
import { eligibilityChecks, getEligibility, type EligConfirmed } from "@/lib/eligibility";
import { fxLabel, normCur, toUsd, usdText, useFx, type FxVersion } from "@/lib/fx";

type Section = { key: string; title: string; text: string };
type Edit = { section: string; by: string; at: string };

const SUBMIT_KEY = "tmp-submitted-to-committee";

/** The value as written in the tender, plus the USD equivalent for reports. */
function valueText(v: number | null, cur: string, fx: FxVersion): string {
  if (v == null || normCur(cur) === "USD") return formatMoney(v, cur);
  const usd = toUsd(v, cur, fx);
  return usd == null
    ? `${formatMoney(v, cur)} (no FSMPC rate for ${normCur(cur)}, so no USD equivalent yet)`
    : `${formatMoney(v, cur)} (about ${usdText(usd)} at ${fxLabel(fx)})`;
}

function buildSections(id: string, fx: FxVersion, eligDone?: EligConfirmed): { sections: Section[]; total: number | null; routing: string } {
  const o = opportunityById(id)!;
  const sc = SCORES.find((s) => s.opportunityId === id);
  const src = sourceById(o.sourceId);
  const total = sc?.total ?? null;
  const routing = sc?.routing ?? "Not yet scored";
  const strengths = (sc?.criteria ?? []).filter((c) => c.score / c.weight >= 0.75).map((c) => `${c.criterion} (${c.score}/${c.weight}): ${c.rationale}.`);
  const gaps = (sc?.criteria ?? []).filter((c) => c.score / c.weight < 0.65).map((c) => `${c.criterion} (${c.score}/${c.weight}) is below target.`);
  const failed = (sc?.gates ?? []).filter((g) => g.result === "Fail").map((g) => `Failed gate: ${g.gate}.`);
  const missing = o.missingFields.map(fieldLabel);
  const checks = eligibilityChecks(o.eligibility).map((c, i) => ({ ...c, ai: c.result, result: eligDone?.results[i] ?? c.result }));
  const eligNote = eligDone ? `Confirmed by ${eligDone.by} (Bid Manager).` : "AI suggestion; not yet confirmed by the Bid Manager.";
  const eligGaps = checks.filter((c) => c.result !== "Met").map((c) => `Eligibility ${c.result === "Not met" ? "not met" : "evidence gap"}: ${c.requirement}.`);
  const notMet = checks.filter((c) => c.result === "Not met");
  const unknown = checks.filter((c) => c.result === "Unknown");
  const rec =
    total == null ? "Draft recommendation: No-Bid unless the failed gate is resolved."
    : notMet.length ? `Draft recommendation: No-Bid, unless a partner who meets “${notMet.map((c) => c.requirement).join("”, “")}” is confirmed.`
    : total >= THRESHOLDS.priority && !unknown.length ? "Draft recommendation: Bid. Strong fit across criteria."
    : total >= THRESHOLDS.standard ? `Draft recommendation: Bid with conditions. Resolve the gaps listed above${unknown.length ? ", including the eligibility evidence gaps," : ""} before mobilising.`
    : "Draft recommendation: No-Bid / monitor. Fit is below the Standard Review threshold.";

  return {
    total,
    routing,
    sections: [
      { key: "summary", title: "1. Executive summary", text: `${o.buyer} is seeking: ${o.title}, in ${o.country} (${o.sector}, ${o.type}). The tender closes on ${formatDate(o.closingDateTime)} (${o.timezone}). Fit score ${total ?? "not available"} / 100, routed to ${routing}.` },
      { key: "buyer", title: "2. Buyer and scope", text: `Buyer: ${o.buyer}, ${o.country}. Procurement method: ${o.procurementMethod}. Estimated value: ${valueText(o.estimatedValue, o.currency, fx)}. Scope: ${o.summary}` },
      { key: "deadlines", title: "3. Key deadlines", text: `Published ${formatDate(o.publishedDate)}. Clarification deadline: ${formatDate(o.clarificationDeadline)}. Closing: ${formatDate(o.closingDateTime)} (${o.timezone}).` },
      { key: "requirements", title: "4. Eligibility and mandatory requirements", text: checks.map((c, i) => `${i + 1}. ${c.requirement} – ${c.result}${c.result !== c.ai ? ` (changed from ${c.ai} by the Bid Manager)` : ""}. Evidence: ${c.evidence}.`).join("\n") + `\n${eligNote}` },
      { key: "score", title: "5. Fit score", text: sc?.criteria.length ? sc.criteria.map((c) => `${c.criterion}: ${c.score} / ${c.weight}`).join("\n") + `\nTotal: ${total} / 100 (${sc.ruleSetVersion})` : "Not scored: a mandatory gate failed." },
      { key: "strengths", title: "6. Strengths", text: strengths.join("\n") || "No criterion scored at 75% or above." },
      { key: "gaps", title: "7. Gaps and risks", text: [...failed, ...eligGaps, ...gaps, ...missing.map((m) => `${m} is not stated in the notice.`)].join("\n") || "No material gaps identified." },
      { key: "clarifications", title: "8. Clarification questions for the buyer", text: [...missing.map((m) => `Please confirm the ${m.toLowerCase()}.`), ...(o.subcontracting === "Not stated" ? ["Please confirm whether joint ventures or subcontracting are permitted."] : [])].join("\n") || "No clarification questions." },
      { key: "recommendation", title: "9. Draft recommendation", text: `${rec} This is advisory; the Functional Leads decides.` },
      { key: "sources", title: "10. Source register", text: [`${src?.organisation ?? o.sourceId} – ${o.sourceRef} – ${o.sourceUrl} – retrieved ${o.retrievedAt}`, ...o.documents.map((d) => `${d.name} – ${d.hash}`)].join("\n") },
    ],
  };
}

function Report() {
  const params = useSearchParams();
  const { role } = useRole();
  const id = params.get("id") ?? SCORES.find((s) => s.total != null)!.opportunityId;
  const o = opportunityById(id);
  const [eligDone, setEligDone] = useState<EligConfirmed | undefined>(undefined);
  useEffect(() => { setEligDone(getEligibility()[id]); }, [id]);
  const fx = useFx();
  const built = useMemo(() => (o ? buildSections(o.id, fx, eligDone) : null), [o, fx, eligDone]);

  const [text, setText] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<Edit[]>([]);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    try { setSubmitted((JSON.parse(sessionStorage.getItem(SUBMIT_KEY) || "[]") as string[]).includes(id)); } catch {}
    setText({}); setHistory([]); setEditing(null);
  }, [id]);

  if (role && !canSee(role.id, "/screening")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Draft prequalification report" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }
  if (!o || !built) return <div className="card">Tender not found.</div>;

  const canEdit = role?.id === "analyst" && !submitted;

  const submit = () => {
    try {
      const list = JSON.parse(sessionStorage.getItem(SUBMIT_KEY) || "[]") as string[];
      if (!list.includes(o.id)) sessionStorage.setItem(SUBMIT_KEY, JSON.stringify([...list, o.id]));
    } catch {}
    setSubmitted(true);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="no-print">
        <PageHeader title="Draft prequalification report" subtitle={`${o.id} · ${o.title}`} />
      </div>

      <article className="card relative overflow-hidden p-8" aria-labelledby="rep-title">
        <div aria-hidden="true" className="pointer-events-none absolute right-6 top-6 rotate-6 rounded border-4 border-red-700/70 px-4 py-1 text-2xl font-black tracking-widest text-red-700/70">DRAFT</div>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Prequalification report · for Functional Leads review</p>
        <h2 id="rep-title" className="mt-1 max-w-3xl text-2xl font-semibold">{o.title}</h2>
        <p className="mt-1 text-sm text-ink-soft">{o.id} · {o.buyer} · {o.country}</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <span className="rounded-md bg-canvas px-3 py-1.5">Fit score <b>{built.total ?? "—"}</b> / 100</span>
          <span className="rounded-md bg-canvas px-3 py-1.5">Routing <b>{built.routing}</b></span>
          <span className="rounded-md bg-canvas px-3 py-1.5">Closes <b>{formatDate(o.closingDateTime)}</b></span>
          <span className="rounded-md bg-canvas px-3 py-1.5">Generated by AI · {o.ai.model}</span>
        </div>
        <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm">AI-generated draft. Advisory only. Every statement links back to the source notice; the Functional Leads makes the decision.</p>

        <div className="mt-6 flex flex-col gap-6">
          {built.sections.map((s) => {
            const value = text[s.key] ?? s.text;
            const changed = s.key in text;
            return (
              <section key={s.key} aria-labelledby={`s-${s.key}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id={`s-${s.key}`} className="text-base font-semibold">
                    {s.title}
                    {changed && <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">Edited</span>}
                  </h3>
                  {canEdit && editing !== s.key && (
                    <button onClick={() => { setEditing(s.key); setDraft(value); }} className="no-print text-sm text-brand underline">Edit</button>
                  )}
                </div>
                {editing === s.key ? (
                  <div className="no-print mt-2 flex flex-col gap-2">
                    <label htmlFor={`t-${s.key}`} className="sr-only">{s.title}</label>
                    <textarea id={`t-${s.key}`} value={draft} onChange={(e) => setDraft(e.target.value)} rows={6} className="rounded-md border border-line px-3 py-2 text-sm" />
                    <div className="flex gap-2">
                      <button onClick={() => { setText({ ...text, [s.key]: draft }); setHistory([{ section: s.title, by: role?.person ?? "", at: new Date().toISOString() }, ...history]); setEditing(null); }} className="btn-primary px-3 py-1.5">Save</button>
                      <button onClick={() => setEditing(null)} className="btn-secondary px-3 py-1.5">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{value}</p>
                )}
                {s.key === "sources" && (
                  <a href={o.sourceUrl} target="_blank" rel="noreferrer" className="no-print mt-1 inline-block text-sm text-brand underline">Open source notice</a>
                )}
              </section>
            );
          })}
        </div>
      </article>

      {history.length > 0 && (
        <section className="card no-print" aria-labelledby="hist-h">
          <h2 id="hist-h" className="text-base font-semibold">Edit history</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {history.map((h, i) => (
              <li key={i} className="py-2">{h.section} edited by {h.by} · {new Date(h.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="card no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {submitted ? (
          <p role="status" className="font-semibold text-green-800">Submitted to the Functional Leads. Status: Committee Review.</p>
        ) : role?.id === "analyst" ? (
          <p className="text-sm text-ink-soft">Check and edit the draft, then submit it to the committee.</p>
        ) : (
          <p className="text-sm text-ink-soft">Read-only for your role. A Bid Manager submits the report.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="btn-secondary">Export to PDF</button>
          {role?.id === "analyst" && !submitted && <button onClick={submit} className="btn-primary">Submit to committee</button>}
          {submitted && <Link href="/tenders" className="btn-primary">Tender register →</Link>}
        </div>
      </section>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="card">Loading…</div>}>
      <Report />
    </Suspense>
  );
}
