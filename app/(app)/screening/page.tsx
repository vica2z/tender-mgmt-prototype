"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { SCORES, THRESHOLDS, WEIGHTS, formatDate, opportunityById, type Score } from "@/lib/data";
import { statusLabel, statusGate } from "@/lib/gates";
import { getDecisions, saveDecision, type Decision } from "@/lib/demoState";
import { eligibilityChecks, eligibilityOutcome, getEligibility, saveEligibility, type EligConfirmed, type EligResult } from "@/lib/eligibility";

const ELIG_STYLE: Record<EligResult, string> = { Met: "bg-green-100 text-green-900", "Not met": "bg-red-100 text-red-900", Unknown: "bg-amber-100 text-amber-900" };
const TONE = { green: "text-green-800", amber: "text-amber-900", red: "text-red-800" } as const;

// Field 23 knock-out gate: a tender that bans subcontracting or joint ventures is flagged at Gate 2.
const KO_GATE = "Subcontracting / JV allowed";

const ROUTE_STYLE: Record<string, string> = {
  "Priority Review": "bg-green-100 text-green-900",
  "Standard Review": "bg-amber-100 text-amber-900",
  "Archive / Monitor": "bg-gray-200 text-gray-800",
  "Blocked – failed gate": "bg-red-100 text-red-900",
  "No-Bid – Gate 2": "bg-gray-200 text-gray-800",
};

type Override = { gate: string; by: string; role: string; reason: string; at: string };

function Screening() {
  const params = useSearchParams();
  const router = useRouter();
  const { role } = useRole();
  const id = params.get("id") ?? SCORES.find((s) => s.total != null)!.opportunityId;
  const base = SCORES.find((s) => s.opportunityId === id) ?? SCORES[0];
  const o = opportunityById(base.opportunityId)!;

  const [overrides, setOverrides] = useState<Record<string, Override[]>>({});
  const [overriding, setOverriding] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [confirming, setConfirming] = useState(false);
  const [nbReason, setNbReason] = useState("");

  const [elig, setElig] = useState<Record<string, EligConfirmed>>({});
  const [picks, setPicks] = useState<EligResult[] | null>(null);

  useEffect(() => { setDecisions(getDecisions()); setElig(getEligibility()); }, []);
  useEffect(() => { setConfirming(false); setNbReason(""); setPicks(null); }, [id]);

  if (role && !canSee(role.id, "/screening")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Screening & scoring" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const canOverride = role?.id === "owner";
  const canConfirm = role?.id === "analyst"; // Bid Manager owns Gate 2
  const noBid = decisions[o.id]?.gate === 2 ? decisions[o.id] : undefined;
  const mine = overrides[o.id] ?? [];
  const gates = base.gates.map((g) => {
    const ov = mine.find((m) => m.gate === g.gate);
    return { ...g, overridden: !!ov, effective: ov ? "Pass" : g.result };
  });
  const allPass = gates.every((g) => g.effective === "Pass");

  // If an override clears all gates, score with the approved weights at a neutral level.
  const s: Score = allPass && !base.allGatesPass
    ? {
        ...base,
        criteria: (Object.entries(WEIGHTS) as [string, number][]).map(([k, w]) => ({
          criterion: { strategic: "Strategic fit", technical: "Technical capability", commercial: "Commercial attractiveness", delivery: "Delivery capacity", partner: "Partner readiness", schedule: "Schedule feasibility" }[k]!,
          key: k, weight: w, score: Math.round(w * 0.6 * 10) / 10, rationale: "Scored after an authorised override", evidence: `${o.sourceRef} – analyst review`,
        })),
      }
    : base;
  const total = allPass ? Math.round(s.criteria.reduce((a, c) => a + c.score, 0)) : null;
  const koFlag = gates.some((g) => g.gate === KO_GATE && g.effective === "Fail");
  const routing = noBid ? "No-Bid – Gate 2" : total == null ? "Blocked – failed gate" : total >= THRESHOLDS.priority ? "Priority Review" : total >= THRESHOLDS.standard ? "Standard Review" : "Archive / Monitor";

  const confirmNoBid = () => {
    if (!nbReason.trim() || !role) return;
    const d: Decision = { decision: "No-Go", conditions: "", reason: nbReason.trim(), by: role.person, at: new Date().toISOString(), gate: 2 };
    saveDecision(o.id, d);
    setDecisions({ ...decisions, [o.id]: d });
    setConfirming(false); setNbReason("");
  };

  // Gate 2 eligibility check (field 19)
  const checks = eligibilityChecks(o.eligibility);
  const eligDone = elig[o.id];
  const current: EligResult[] = eligDone?.results ?? picks ?? checks.map((c) => c.result);
  const outcome = eligibilityOutcome(current);
  const canCheck = role?.id === "analyst";
  const confirmElig = () => {
    if (!role) return;
    const c: EligConfirmed = { results: current, by: role.person, at: new Date().toISOString() };
    saveEligibility(o.id, c);
    setElig({ ...elig, [o.id]: c });
  };

  const saveOverride = (gate: string) => {
    if (!reason.trim() || !role) return;
    setOverrides({ ...overrides, [o.id]: [...mine, { gate, by: role.person, role: role.name, reason: reason.trim(), at: new Date().toISOString() }] });
    setOverriding(null); setReason("");
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Screening & scoring" subtitle="Mandatory gates first, then a 0–100 weighted fit score with routing." />

      <div className="card flex flex-wrap items-end gap-4">
        <div className="flex min-w-[280px] flex-1 flex-col gap-1">
          <label htmlFor="pick" className="text-sm font-semibold">Tender</label>
          <select id="pick" value={o.id} onChange={(e) => router.push(`/screening?id=${e.target.value}`)} className="rounded-md border border-line px-3 py-2">
            {SCORES.map((sc) => {
              const t = opportunityById(sc.opportunityId)!;
              return <option key={sc.opportunityId} value={sc.opportunityId}>{t.id} – {t.title} ({sc.total ?? "blocked"})</option>;
            })}
          </select>
        </div>
        <Link href={`/discovery/detail?id=${o.id}`} className="btn-secondary">← AI extraction</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card px-4 py-3 sm:col-span-2">
          <div className="text-xs text-ink-soft">{o.id} · {o.buyer}</div>
          <div className="mt-1 font-semibold">{o.title}</div>
          <div className="text-xs text-ink-soft">Closes {formatDate(o.closingDateTime)} · status {statusLabel(noBid ? "No-Go" : o.status)}</div>
        </div>
        <div className="card px-4 py-3">
          <div className="text-xs text-ink-soft">Fit score</div>
          <div className="mt-1 text-3xl font-semibold">{total ?? "—"}<span className="text-base text-ink-soft"> / 100</span></div>
        </div>
        <div className="card px-4 py-3">
          <div className="text-xs text-ink-soft">Routing</div>
          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${ROUTE_STYLE[routing]}`}>{routing}</span>
        </div>
      </div>

      {noBid ? (
        <section className="card border-l-4 border-gray-500" role="status">
          <h2 className="text-base font-semibold">No-Bid confirmed at Gate 2</h2>
          <p className="mt-1 text-sm">By {noBid.by} (Bid Manager) on {formatDate(noBid.at)}: “{noBid.reason}”. The record is closed as No-Bid and kept as history; it is not deleted.</p>
        </section>
      ) : koFlag ? (
        <section className="card border-l-4 border-amber-500" role="alert">
          <h2 className="text-base font-semibold">Gate 2 knock-out flag: subcontracting / JV not allowed</h2>
          <p className="mt-1 text-sm">This tender does not allow subcontracting or joint ventures (field 23). FSMPC needs partners for most EPC work, so the Bid Manager should confirm No-Bid. The system does not drop the tender by itself.</p>
        </section>
      ) : null}

      <section className="card p-0" aria-labelledby="gates-h">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id="gates-h" className="text-base font-semibold">1. Mandatory gates</h2>
          <span className="text-xs text-ink-soft">Checked before any score. One failed gate blocks scoring.</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr>
                <th scope="col" className="px-5 py-2" style={{ width: "30%" }}>Gate</th>
                <th scope="col" className="px-5 py-2" style={{ width: "16%" }}>Result</th>
                <th scope="col" className="px-5 py-2" style={{ width: "30%" }}>Evidence</th>
                <th scope="col" className="px-5 py-2" style={{ width: "24%" }}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {gates.map((g) => {
                const ov = mine.find((m) => m.gate === g.gate);
                const seeded = base.override && g.result === "Fail" && !ov ? base.override : null;
                return (
                  <tr key={g.gate} className="align-top">
                    <th scope="row" className="px-5 py-3 text-left font-semibold">{g.gate}{g.gate === KO_GATE && <span className="mt-0.5 block text-xs font-normal text-ink-soft">Field 23 · knock-out check</span>}</th>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${g.effective === "Pass" ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>
                        {g.overridden ? "Pass (overridden)" : g.result}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{g.evidence}</td>
                    <td className="px-5 py-3">
                      {ov ? (
                        <span className="text-xs">By {ov.by} ({ov.role}): “{ov.reason}”</span>
                      ) : seeded ? (
                        <span className="text-xs">Previously overridden by {seeded.by} ({seeded.role}): “{seeded.reason}” – {formatDate(seeded.at)}</span>
                      ) : g.gate === KO_GATE && g.result === "Fail" && noBid ? (
                        <span className="text-xs">No-Bid confirmed by {noBid.by} (Bid Manager).</span>
                      ) : g.gate === KO_GATE && g.result === "Fail" && confirming ? (
                        <div className="flex flex-col gap-2">
                          <label htmlFor="nb-r" className="text-xs font-semibold">Reason for No-Bid (required)</label>
                          <input id="nb-r" value={nbReason} onChange={(e) => setNbReason(e.target.value)} className="rounded-md border border-line px-2 py-1.5" placeholder="e.g. Needs a partner; tender bans JV and subcontracting" />
                          <div className="flex gap-2">
                            <button onClick={confirmNoBid} disabled={!nbReason.trim()} className="btn-primary px-3 py-1.5 disabled:opacity-50">Confirm No-Bid</button>
                            <button onClick={() => setConfirming(false)} className="btn-secondary px-3 py-1.5">Cancel</button>
                          </div>
                        </div>
                      ) : g.gate === KO_GATE && g.result === "Fail" && canConfirm ? (
                        <div className="flex flex-col items-start gap-1">
                          <button onClick={() => setConfirming(true)} className="text-brand underline">Confirm No-Bid</button>
                          <span className="text-xs text-ink-soft">If the AI misread the clause, the Framework Owner (ETP) can override.</span>
                        </div>
                      ) : g.gate === KO_GATE && g.result === "Fail" && !canOverride ? (
                        <span className="text-xs text-ink-soft">The Bid Manager confirms No-Bid at Gate 2.</span>
                      ) : g.result === "Fail" ? (
                        overriding === g.gate ? (
                          <div className="flex flex-col gap-2">
                            <label htmlFor="ov-r" className="text-xs font-semibold">Reason (required)</label>
                            <input id="ov-r" value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-md border border-line px-2 py-1.5" placeholder="e.g. Registration confirmed by legal" />
                            <div className="flex gap-2">
                              <button onClick={() => saveOverride(g.gate)} disabled={!reason.trim()} className="btn-primary px-3 py-1.5 disabled:opacity-50">Record override</button>
                              <button onClick={() => setOverriding(null)} className="btn-secondary px-3 py-1.5">Cancel</button>
                            </div>
                          </div>
                        ) : canOverride ? (
                          <button onClick={() => setOverriding(g.gate)} className="text-brand underline">Override with reason</button>
                        ) : (
                          <span className="text-xs text-ink-soft">Only the Framework Owner (ETP) can override.</span>
                        )
                      ) : <span className="text-xs text-ink-soft">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-0" aria-labelledby="elig-h">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id="elig-h" className="text-base font-semibold">2. Eligibility check (field 19)</h2>
          <span className="text-xs text-ink-soft">Each requirement is compared with FSMPC’s capability register. The AI suggests; the Bid Manager confirms.</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm" data-nosort>
            <thead className="text-xs text-ink-soft">
              <tr>
                <th scope="col" className="px-5 py-2" style={{ width: "32%" }}>Requirement</th>
                <th scope="col" className="px-5 py-2" style={{ width: "18%" }}>Result</th>
                <th scope="col" className="px-5 py-2">Evidence (capability register)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {checks.map((c, i) => {
                const r = current[i];
                return (
                  <tr key={c.requirement} className="align-top">
                    <th scope="row" className="px-5 py-3 text-left font-normal">{c.requirement}</th>
                    <td className="px-5 py-3">
                      {canCheck && !eligDone ? (
                        <select aria-label={`Result for: ${c.requirement}`} value={r}
                          onChange={(e) => { const next = [...current]; next[i] = e.target.value as EligResult; setPicks(next); }}
                          className="rounded-md border border-line px-2 py-1 text-sm">
                          <option>Met</option><option>Not met</option><option>Unknown</option>
                        </select>
                      ) : (
                        <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${ELIG_STYLE[r]}`}>{r}</span>
                      )}
                      {r !== c.result && <span className="mt-1 block text-xs text-ink-soft">AI suggested: {c.result}</span>}
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{c.evidence}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
          <p className={`text-sm font-semibold ${TONE[outcome.tone]}`}>{outcome.text}</p>
          {eligDone ? (
            <span className="text-xs text-ink-soft">Confirmed by {eligDone.by} (Bid Manager) · {formatDate(eligDone.at)}</span>
          ) : canCheck ? (
            <button onClick={confirmElig} className="btn-primary px-3 py-1.5">Confirm eligibility check</button>
          ) : (
            <span className="text-xs text-ink-soft">AI suggestion. The Bid Manager confirms it.</span>
          )}
        </div>
      </section>

      <section className="card p-0" aria-labelledby="crit-h">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id="crit-h" className="text-base font-semibold">3. Weighted fit score</h2>
          <span className="text-xs text-ink-soft">{s.ruleSetVersion} · weights total {Object.values(WEIGHTS).reduce((a, b) => a + b, 0)}</span>
        </div>
        {allPass ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="text-xs text-ink-soft">
                <tr>
                  <th scope="col" className="px-5 py-2" style={{ width: "22%" }}>Criterion</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "8%" }}>Weight</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "24%" }}>Score</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "26%" }}>Rationale</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "20%" }}>Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.criteria.map((c) => (
                  <tr key={c.key} className="align-top">
                    <th scope="row" className="px-5 py-3 text-left font-semibold">{c.criterion}</th>
                    <td className="px-5 py-3">{c.weight}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-canvas" aria-hidden="true">
                          <div className="h-2 rounded-full bg-brand" style={{ width: `${(c.score / c.weight) * 100}%` }} />
                        </div>
                        <span className="w-16 text-right">{c.score} / {c.weight}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{c.rationale}</td>
                    <td className="px-5 py-3"><a href={o.sourceUrl} target="_blank" rel="noreferrer" className="text-brand underline">{c.evidence}</a></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink">
                  <th scope="row" className="px-5 py-3 text-left">Total</th>
                  <td className="px-5 py-3">100</td>
                  <td className="px-5 py-3 font-semibold">{total} / 100</td>
                  <td className="px-5 py-3" colSpan={2}>
                    Routing: Priority Review {THRESHOLDS.priority}–100 · Standard Review {THRESHOLDS.standard}–{THRESHOLDS.priority - 1} · Archive / Monitor below {THRESHOLDS.standard}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="px-5 py-4 text-sm">Not scored: a mandatory gate failed. An authorised Framework Owner (ETP) can override the gate with a recorded reason.</p>
        )}
      </section>

      <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft">The score is advisory. The Functional Leads makes the bid / no-bid decision.</p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/screening/report?id=${o.id}`} className="btn-primary">Open draft report →</Link>
        </div>
      </section>
    </div>
  );
}

export default function ScreeningPage() {
  return (
    <Suspense fallback={<div className="card">Loading…</div>}>
      <Screening />
    </Suspense>
  );
}
