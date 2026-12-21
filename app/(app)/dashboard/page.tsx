"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Money } from "@/components/Money";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { OPPORTUNITIES, SCORES, SOURCES, formatDate, formatMoney, sourceById, type TenderStatus } from "@/lib/data";
import { getDecisions, getSubmitted, liveStatus } from "@/lib/demoState";
import { statusLabel, statusGate } from "@/lib/gates";
import { fxLabel, missingNote, sumUsd, useFx } from "@/lib/fx";
import NOTICES from "@/data/notices.json";

// Sample history for win rate and bid cost (prototype data only).
// EPC Readiness Framework v1.3 §12 annual indicators (sample, 2026). D and E match the quarterly history below.
const FUNNEL = [
  { k: "A", label: "Registered", value: 52 },
  { k: "B", label: "Passed knock-out", value: 31 },
  { k: "C", label: "Pre-qualified", value: 20 },
  { k: "D", label: "Submitted", value: 14 },
  { k: "E", label: "Won", value: 6 },
];
const HISTORY = [
  { quarter: "Q1 2026", bids: 3, won: 1, cost: 160 },
  { quarter: "Q2 2026", bids: 4, won: 2, cost: 200 },
  { quarter: "Q3 2026", bids: 5, won: 2, cost: 240 },
  { quarter: "Q4 2026", bids: 2, won: 1, cost: 90 },
];

const STAGES: { label: string; statuses: TenderStatus[] }[] = [
  { label: "Gate 1 · Intake", statuses: ["Discovered", "Extracted"] },
  { label: "Gate 2 · Qualification", statuses: ["Screened"] },
  { label: "Gate 3 · Bid / No-Bid", statuses: ["Analyst Review", "Committee Review"] },
  { label: "Qualify Further", statuses: ["Hold"] },
  { label: "Gates 4–9 · In bid", statuses: ["Go", "Pursuit"] },
  { label: "No-Bid / Closed", statuses: ["No-Go", "Closed"] },
];

/* ---------- Power BI-style report visuals ---------- */

const C = { teal: "#2EC4B6", blue: "#3A86FF", amber: "#FFBE0B", pink: "#FF5D8F", purple: "#8338EC", grey: "#5B6B8C" };
const PALETTE = [C.blue, C.teal, C.amber, C.pink, C.purple, "#06D6A0", C.grey];

function Tile({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  const id = title.replace(/\W+/g, "-").toLowerCase();
  return (
    <section aria-labelledby={id} className={`rounded-lg border border-[#1E3A66] bg-[#12264A] p-4 text-white shadow-[0_4px_12px_rgba(0,0,0,0.25)] ${className}`}>
      <h2 id={id} className="mb-3 text-sm font-semibold text-white/90">{title}</h2>
      {children}
    </section>
  );
}

function Kpi({ label, value, sub, color, warn }: { label: string; value: string; sub?: string; color: string; warn?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-[#1E3A66] bg-[#12264A] px-4 py-3 text-white">
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: color }} aria-hidden="true" />
      <div className="text-xs uppercase tracking-wide text-white/60">{label}</div>
      <div className="mt-1 text-2xl font-semibold" style={{ color }}>{value}</div>
      {sub && <div className={`text-xs ${warn ? "text-[#FFB86B]" : "text-white/60"}`}>{sub}</div>}
    </div>
  );
}

function HBars({ rows, unit = "" }: { rows: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2">
      {rows.map((r, i) => (
        <li key={r.label} className="grid grid-cols-[120px_1fr_40px] items-center gap-2 text-xs sm:grid-cols-[140px_1fr_40px]">
          <span className="truncate text-white/80" title={r.label}>{r.label}</span>
          <span className="h-4 rounded-sm bg-white/5" aria-hidden="true">
            <span className="block h-4 rounded-sm" style={{ width: `${(r.value / max) * 100}%`, background: `linear-gradient(90deg, ${PALETTE[i % PALETTE.length]}, ${PALETTE[i % PALETTE.length]}AA)` }} />
          </span>
          <span className="text-right font-semibold">{r.value}{unit}</span>
        </li>
      ))}
    </ul>
  );
}

function Donut({ rows, center, sub }: { rows: { label: string; value: number }[]; center: string; sub: string }) {
  const total = Math.max(1, rows.reduce((a, r) => a + r.value, 0));
  const R = 40, L = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-32 w-32 shrink-0" role="img" aria-label={rows.map((r) => `${r.label} ${r.value}`).join(", ")}>
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
        {rows.map((r, i) => {
          const len = (r.value / total) * L;
          const el = <circle key={r.label} cx="50" cy="50" r={R} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="12" strokeDasharray={`${len} ${L - len}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" />;
          off += len;
          return el;
        })}
        <text x="50" y="49" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="600">{center}</text>
        <text x="50" y="62" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="7">{sub}</text>
      </svg>
      <ul className="space-y-1 text-xs">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />{r.label}<b className="ml-1">{r.value}</b></li>
        ))}
      </ul>
    </div>
  );
}

function Gauge({ label, value, color }: { label: string; value: number; color: string }) {
  const R = 30, L = Math.PI * R;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 80 48" className="h-20 w-32" role="img" aria-label={`${label} ${value}%`}>
        <path d="M10 42 A30 30 0 0 1 70 42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
        <path d="M10 42 A30 30 0 0 1 70 42" fill="none" stroke={color} strokeWidth="9" strokeDasharray={`${(value / 100) * L} ${L}`} />
        <text x="40" y="40" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="600">{value}%</text>
      </svg>
      <span className="text-center text-xs text-white/70">{label}</span>
    </div>
  );
}

function Columns({ rows }: { rows: { label: string; bids: number; won: number; cost: number }[] }) {
  const maxB = Math.max(1, ...rows.map((r) => r.bids));
  const maxC = Math.max(1, ...rows.map((r) => r.cost));
  const W = 300, H = 150, bw = W / rows.length;
  const pts = rows.map((r, i) => `${i * bw + bw / 2},${H - 20 - (r.cost / maxC) * (H - 40)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={rows.map((r) => `${r.label}: ${r.won} won of ${r.bids}, cost USD ${r.cost}`).join("; ")}>
        {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H - 20 - f * (H - 40)} y2={H - 20 - f * (H - 40)} stroke="rgba(255,255,255,0.07)" />)}
        {rows.map((r, i) => {
          const x = i * bw + bw / 2;
          const hb = (r.bids / maxB) * (H - 40), hw = (r.won / maxB) * (H - 40);
          return (
            <g key={r.label}>
              <rect x={x - 22} y={H - 20 - hb} width="20" height={hb} rx="2" fill={C.blue} />
              <rect x={x + 2} y={H - 20 - hw} width="20" height={hw} rx="2" fill={C.teal} />
              <text x={x} y={H - 6} textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="9">{r.label}</text>
            </g>
          );
        })}
        <polyline points={pts} fill="none" stroke={C.amber} strokeWidth="2" />
        {rows.map((r, i) => <circle key={r.label} cx={i * bw + bw / 2} cy={H - 20 - (r.cost / maxC) * (H - 40)} r="3" fill={C.amber} />)}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-xs text-white/80">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.blue }} />Bids</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.teal }} />Won</span>
        <span className="flex items-center gap-1"><span className="h-0.5 w-4" style={{ background: C.amber }} />Bid cost (USD)</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { role } = useRole();
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<ReturnType<typeof getDecisions>>({});
  useEffect(() => { setSubmitted(getSubmitted()); setDecisions(getDecisions()); }, []);
  const [src, setSrc] = useState("");
  const fx = useFx();

  const live = useMemo(() => OPPORTUNITIES.map((o) => ({ ...o, status: liveStatus(o.id, o.status, submitted, decisions) })), [submitted, decisions]);

  if (role && !canSee(role.id, "/dashboard")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Dashboard" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const inScope = src ? live.filter((o) => o.sourceId === src) : live;
  const sources = Array.from(new Set(OPPORTUNITIES.map((o) => o.sourceId))).map((id) => ({ id, label: sourceById(id)?.organisation.split(" (")[0] ?? id }));
  const active = inScope.filter((o) => !["No-Go", "Closed"].includes(o.status));
  const pipe = sumUsd(active, fx); // each tender keeps its own currency; the total is converted to USD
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
    <div className="flex flex-col gap-4">
      <PageHeader title="Dashboard" subtitle="Pipeline, deadlines, win rate and service health from the governed records. In the live build this is a Power BI report." />

      <div className="rounded-lg bg-[#0B1A33] p-3 sm:p-4">
        {/* Report header + slicer */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-white">
          <div>
            <div className="text-lg font-semibold">Tender Pipeline Report</div>
            <div className="text-xs text-white/60">Sample data · refreshed from the tender register · totals in USD (FSMPC reporting currency), converted from each tender’s own currency with {fxLabel(fx)}</div>
          </div>
          <label className="flex items-center gap-2 text-xs text-white/80">Source
            <select value={src} onChange={(e) => setSrc(e.target.value)} className="!border-[#1E3A66] !bg-[#12264A] px-2 text-xs !text-white">
              <option value="">All sources</option>
              {sources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Kpi label="Active tenders" value={String(active.length)} color={C.blue} />
          <Kpi label="Pipeline value" value={formatMoney(pipe.total, "USD")} sub={pipe.missing.length ? missingNote(pipe.missing) : `Converted with FSMPC rates ${fx.version}`} warn={pipe.missing.length > 0} color={C.teal} />
          <Kpi label="Win rate (E/D, 2026)" value={`${winRate}%`} sub={`${won} won of ${bids} submitted`} color={C.amber} />
          <Kpi label="Avg fit score" value={String(avgScore)} sub={`${scored.length} scored`} color={C.pink} />
          <Kpi label="Bid cost (2026)" value={formatMoney(HISTORY.reduce((a, h) => a + h.cost, 0), "USD")} color={C.purple} />
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <Tile title="Framework KPIs – EPC Readiness Framework §12 (2026)" className="lg:col-span-2">
            <HBars rows={FUNNEL.map((f) => ({ label: `${f.k} · ${f.label}`, value: f.value }))} />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { l: "Win rate (E / D)", v: Math.round((FUNNEL[4].value / FUNNEL[3].value) * 100), c: C.amber },
                { l: "Success rate (E / B)", v: Math.round((FUNNEL[4].value / FUNNEL[1].value) * 100), c: C.teal },
                { l: "Early no-bid rate", v: Math.round(((FUNNEL[0].value - FUNNEL[2].value) / FUNNEL[0].value) * 100), c: C.pink },
                { l: "Submission rate (D / C)", v: Math.round((FUNNEL[3].value / FUNNEL[2].value) * 100), c: C.blue },
              ].map((r) => (
                <div key={r.l} className="rounded-md bg-white/5 px-3 py-2"><div className="text-xs text-white/60">{r.l}</div><div className="text-xl font-semibold" style={{ color: r.c }}>{r.v}%</div></div>
              ))}
            </div>
          </Tile>
          <Tile title="Award notices and cancellations">
            {(() => {
              const aw = NOTICES.filter((n) => n.type === "Award"), cn = NOTICES.filter((n) => n.type === "Cancellation");
              const ours = aw.filter((n) => n.linkedTender).length;
              return (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-md bg-white/5 px-3 py-2"><div className="text-xs text-white/60">Award notices</div><div className="text-xl font-semibold" style={{ color: C.teal }}>{aw.length}</div><div className="text-xs text-white/50">{ours} ours · {aw.length - ours} market</div></div>
                    <div className="rounded-md bg-white/5 px-3 py-2"><div className="text-xs text-white/60">Cancellations</div><div className="text-xl font-semibold" style={{ color: C.grey }}>{cn.length}</div><div className="text-xs text-white/50">{cn.filter((n) => n.linkedTender).length} affected our tenders</div></div>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-white/70">
                    {aw.filter((n) => !n.linkedTender).map((n) => <li key={n.id}><b className="text-white">{n.awardedTo}</b> · {n.country} · <Money v={n.value} cur={n.currency} inline subClass="text-white/50" warnClass="text-[#FFB86B]" /></li>)}
                  </ul>
                  <Link href="/discovery" className="mt-2 inline-block text-xs text-[#7FB2FF] underline">Open Discovery feed</Link>
                </>
              );
            })()}
          </Tile>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <Tile title="Pipeline by stage" className="lg:col-span-2">
            <HBars rows={STAGES.map((s) => ({ label: s.label, value: inScope.filter((o) => s.statuses.includes(o.status)).length }))} />
          </Tile>
          <Tile title="Connector health">
            <Donut rows={health} center={String(SOURCES.length)} sub="portals" />
            <ul className="mt-3 space-y-1 text-xs text-white/70">
              {SOURCES.filter((s) => ["Degraded", "Suspended"].includes(s.health)).map((s) => <li key={s.id}><b className="text-white">{s.id}</b> · {s.health}</li>)}
            </ul>
            <Link href="/sources" className="mt-2 inline-block text-xs text-[#7FB2FF] underline">Open Source catalogue</Link>
          </Tile>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <Tile title="Bids, wins and bid cost by quarter (sample)">
            <Columns rows={HISTORY.map((h) => ({ label: h.quarter.replace(" 2026", ""), bids: h.bids, won: h.won, cost: h.cost }))} />
          </Tile>
          <Tile title="Tenders by source">
            <HBars rows={bySource} />
          </Tile>
          <Tile title="AI quality">
            <div className="grid grid-cols-2 gap-2">
              <Gauge label="Extraction confidence" value={avgConf} color={C.teal} />
              <Gauge label="Routed to human review" value={needReview} color={C.amber} />
              <Gauge label="With “Not stated” fields" value={missingRate} color={C.pink} />
              <Gauge label="Deadline accuracy target" value={95} color={C.blue} />
            </div>
          </Tile>
        </div>

        <Tile title="Upcoming deadlines" className="mt-3">
          <div className="overflow-x-auto">
            <table data-nosort className="w-full min-w-[560px] text-left text-xs">
              <thead className="!bg-transparent"><tr className="border-b border-[#1E3A66]"><th className="!border-[#1E3A66] py-2 pr-3 font-semibold !text-white/60">Tender</th><th className="!border-[#1E3A66] py-2 pr-3 font-semibold !text-white/60">Status</th><th className="!border-[#1E3A66] py-2 pr-3 text-right font-semibold !text-white/60">Value</th><th className="!border-[#1E3A66] py-2 pr-3 font-semibold !text-white/60">Closes</th><th className="!border-[#1E3A66] py-2 font-semibold !text-white/60">Days left</th></tr></thead>
              <tbody>
                {deadlines.map((o) => {
                  const days = Math.round((new Date(o.closingDateTime).getTime() - now) / 86_400_000);
                  const col = days <= 45 ? C.pink : days <= 75 ? C.amber : C.teal;
                  return (
                    <tr key={o.id} className="!border-t-0 border-b border-white/5 hover:!bg-white/5">
                      <td className="py-2 pr-3"><Link href="/tenders" className="font-semibold text-white hover:underline">{o.title}</Link><span className="block text-white/50">{o.id}</span></td>
                      <td className="py-2 pr-3 text-white/80">{statusLabel(o.status)}</td>
                      <td className="py-2 pr-3 text-right"><Money v={o.estimatedValue} cur={o.currency} subClass="text-white/50" warnClass="text-[#FFB86B]" /></td>
                      <td className="py-2 pr-3 text-white/80">{formatDate(o.closingDateTime)}</td>
                      <td className="py-2">
                        <div className="flex items-center gap-2"><span className="h-2 w-20 rounded-sm bg-white/10"><span className="block h-2 rounded-sm" style={{ width: `${Math.min(100, (days / 120) * 100)}%`, background: col }} /></span><b style={{ color: col }}>{days}</b></div>
                      </td>
                    </tr>
                  );
                })}
                {deadlines.length === 0 && <tr><td colSpan={5} className="py-3 text-white/60">No active tenders for this source.</td></tr>}
              </tbody>
            </table>
          </div>
        </Tile>
        <p className="mt-3 text-xs text-white/50">AI quality is measured against analyst corrections and reviewed weekly by Tender Operations and monthly by the Framework Owner (ETP).</p>
      </div>
    </div>
  );
}
