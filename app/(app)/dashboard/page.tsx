"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { OPPORTUNITIES, SCORES, SOURCES, formatDate, formatMoney, sourceById, type TenderStatus } from "@/lib/data";
import { getDecisions, getSubmitted, liveStatus } from "@/lib/demoState";

// Sample history for win rate and bid cost (prototype data only).
const HISTORY = [
  { quarter: "Q1 2026", bids: 3, won: 1, cost: 41000 },
  { quarter: "Q2 2026", bids: 4, won: 2, cost: 52000 },
  { quarter: "Q3 2026", bids: 5, won: 2, cost: 63000 },
  { quarter: "Q4 2026", bids: 2, won: 1, cost: 24000 },
];

const STAGES: { label: string; statuses: TenderStatus[] }[] = [
  { label: "Discovered", statuses: ["Discovered", "Extracted"] },
  { label: "Screened", statuses: ["Screened"] },
  { label: "Analyst review", statuses: ["Analyst Review"] },
  { label: "Committee review", statuses: ["Committee Review"] },
  { label: "Go / Pursuit", statuses: ["Go", "Pursuit"] },
  { label: "Hold", statuses: ["Hold"] },
  { label: "No-Go / Closed", statuses: ["No-Go", "Closed"] },
];

function Bars({ rows, unit = "" }: { rows: { label: string; value: number; note?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="mt-3 space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[140px_1fr_48px] items-center gap-3 text-sm">
          <span className="truncate" title={r.label}>{r.label}</span>
          <span className="h-3 rounded-full bg-canvas" aria-hidden="true"><span className="block h-3 rounded-full bg-brand" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="text-right font-semibold">{r.value}{unit}</span>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const { role } = useRole();
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<ReturnType<typeof getDecisions>>({});
  useEffect(() => { setSubmitted(getSubmitted()); setDecisions(getDecisions()); }, []);

  const live = useMemo(() => OPPORTUNITIES.map((o) => ({ ...o, status: liveStatus(o.id, o.status, submitted, decisions) })), [submitted, decisions]);

  if (role && !canSee(role.id, "/dashboard")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Dashboard" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const active = live.filter((o) => !["No-Go", "Closed"].includes(o.status));
  const pipelineValue = active.reduce((a, o) => a + (o.estimatedValue ?? 0), 0);
  const bids = HISTORY.reduce((a, h) => a + h.bids, 0), won = HISTORY.reduce((a, h) => a + h.won, 0);
  const winRate = Math.round((won / bids) * 100);
  const scored = SCORES.filter((s) => s.total != null);
  const avgScore = Math.round(scored.reduce((a, s) => a + (s.total ?? 0), 0) / scored.length);
  const avgConf = Math.round((OPPORTUNITIES.reduce((a, o) => a + o.ai.confidence, 0) / OPPORTUNITIES.length) * 100);
  const needReview = Math.round((OPPORTUNITIES.filter((o) => o.ai.needsReview).length / OPPORTUNITIES.length) * 100);
  const missingRate = Math.round((OPPORTUNITIES.filter((o) => o.missingFields.length).length / OPPORTUNITIES.length) * 100);
  const deadlines = active.slice().sort((a, b) => a.closingDateTime.localeCompare(b.closingDateTime)).slice(0, 6);
  const now = new Date("2026-12-11").getTime();
  const bySource = Array.from(new Set(OPPORTUNITIES.map((o) => o.sourceId))).map((id) => ({ label: sourceById(id)?.organisation.split(" (")[0] ?? id, value: OPPORTUNITIES.filter((o) => o.sourceId === id).length }));
  const health = (["Active", "Degraded", "Suspended", "Retired"] as const).map((h) => ({ label: h, value: SOURCES.filter((s) => s.health === h).length }));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Dashboard" subtitle="Pipeline, deadlines, win rate and service health from the governed records. In the live build this is a Power BI report." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { l: "Active tenders", v: String(active.length) },
          { l: "Active pipeline value", v: `USD ${(pipelineValue / 1_000_000).toFixed(1)}m` },
          { l: "Win rate (2026, sample)", v: `${winRate}%`, s: `${won} won of ${bids} bids` },
          { l: "Average fit score", v: String(avgScore), s: `${scored.length} scored tenders` },
          { l: "Bid cost (2026, sample)", v: `USD ${Math.round(HISTORY.reduce((a, h) => a + h.cost, 0) / 1000)}k` },
        ].map((t) => (
          <div key={t.l} className="card px-4 py-3">
            <div className="text-xs text-ink-soft">{t.l}</div>
            <div className="mt-1 text-2xl font-semibold">{t.v}</div>
            {t.s && <div className="text-xs text-ink-soft">{t.s}</div>}
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="pipe-h">
          <h2 id="pipe-h" className="text-base font-semibold">Pipeline by stage</h2>
          <Bars rows={STAGES.map((s) => ({ label: s.label, value: live.filter((o) => s.statuses.includes(o.status)).length }))} />
        </section>
        <section className="card" aria-labelledby="src-h">
          <h2 id="src-h" className="text-base font-semibold">Tenders by source</h2>
          <Bars rows={bySource} />
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2" aria-labelledby="dl-h">
          <h2 id="dl-h" className="text-base font-semibold">Upcoming deadlines</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {deadlines.map((o) => {
              const days = Math.round((new Date(o.closingDateTime).getTime() - now) / 86_400_000);
              return (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><Link href="/tenders" className="font-semibold text-brand hover:underline">{o.title}</Link><span className="block text-xs text-ink-soft">{o.id} · {o.status} · {formatMoney(o.estimatedValue, o.currency)}</span></span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${days <= 45 ? "bg-red-100 text-red-900" : days <= 75 ? "bg-amber-100 text-amber-900" : "bg-canvas"}`}>
                    {formatDate(o.closingDateTime)} · {days} days
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="card" aria-labelledby="win-h">
          <h2 id="win-h" className="text-base font-semibold">Win rate by quarter (sample)</h2>
          <Bars rows={HISTORY.map((h) => ({ label: `${h.quarter} (${h.won}/${h.bids})`, value: Math.round((h.won / h.bids) * 100) }))} unit="%" />
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="hl-h">
          <h2 id="hl-h" className="text-base font-semibold">Connector health</h2>
          <Bars rows={health} />
          <ul className="mt-3 space-y-1 text-xs">
            {SOURCES.filter((s) => ["Degraded", "Suspended"].includes(s.health)).map((s) => <li key={s.id}><b>{s.id}</b> · {s.health} · {s.organisation}</li>)}
          </ul>
          <Link href="/sources" className="mt-2 inline-block text-sm text-brand underline">Open Source catalogue</Link>
        </section>
        <section className="card" aria-labelledby="q-h">
          <h2 id="q-h" className="text-base font-semibold">AI quality</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-canvas px-3 py-2"><dt className="text-xs text-ink-soft">Average extraction confidence</dt><dd className="text-xl font-semibold">{avgConf}%</dd></div>
            <div className="rounded-md bg-canvas px-3 py-2"><dt className="text-xs text-ink-soft">Routed to human review</dt><dd className="text-xl font-semibold">{needReview}%</dd></div>
            <div className="rounded-md bg-canvas px-3 py-2"><dt className="text-xs text-ink-soft">Tenders with “Not stated” fields</dt><dd className="text-xl font-semibold">{missingRate}%</dd></div>
            <div className="rounded-md bg-canvas px-3 py-2"><dt className="text-xs text-ink-soft">Deadline accuracy target</dt><dd className="text-xl font-semibold">≥ 95%</dd></div>
          </dl>
          <p className="mt-2 text-xs text-ink-soft">Measured against analyst corrections. Reviewed weekly by Tender Operations and monthly by the Business Owner.</p>
        </section>
      </div>
    </div>
  );
}
