"use client";

import NOTICES from "@/data/notices.json";
import SKIPPED from "@/data/skipped.json";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Money } from "@/components/Money";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { OPPORTUNITIES, formatDate, sourceById, type Opportunity } from "@/lib/data";
import { scopeLabel, scopeOf, useScope } from "@/lib/scope";

type Change = Opportunity["changeStatus"];
const CHANGE_STYLE: Record<Change, string> = {
  New: "bg-brand text-white",
  Changed: "bg-amber-100 text-amber-900",
  Unchanged: "bg-canvas text-ink-soft",
  Withdrawn: "bg-gray-200 text-gray-800",
};

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export default function DiscoveryPage() {
  const { role } = useRole();
  const [change, setChange] = useState<"" | Change>("");
  const [source, setSource] = useState("");
  const [reviewOnly, setReviewOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<{ at: string; found: number; newItems: number } | null>(null);
  const scope = useScope();

  useEffect(() => {
    try { const s = sessionStorage.getItem("tmp-last-scan"); if (s) setLastScan(JSON.parse(s)); } catch {}
  }, []);

  const sources = Array.from(new Set(OPPORTUNITIES.map((o) => o.sourceId)));
  const rows = useMemo(
    () => OPPORTUNITIES
      .filter((o) => (!change || o.changeStatus === change) && (!source || o.sourceId === source) && (!reviewOnly || o.ai.needsReview))
      .sort((a, b) => b.retrievedAt.localeCompare(a.retrievedAt)),
    [change, source, reviewOnly],
  );

  if (role && !canSee(role.id, "/discovery")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Discovery feed" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const count = (c: Change) => OPPORTUNITIES.filter((o) => o.changeStatus === c).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Discovery feed" subtitle={`Tenders found by the latest scans in the country scope (${scopeLabel(scope)}, plus regional notices that cover FSM). Every item keeps its source link and retrieval time.`} />

      {lastScan && (
        <div role="status" className="card border border-green-600/40 bg-green-50 text-sm">
          Last scan {new Date(lastScan.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}: {lastScan.found} items found, {lastScan.newItems} new tenders sent for AI extraction.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {(["New", "Changed", "Unchanged", "Withdrawn"] as Change[]).map((c) => (
          <button key={c} onClick={() => setChange(change === c ? "" : c)} aria-pressed={change === c}
            className={`card px-4 py-3 text-left transition hover:ring-2 hover:ring-brand ${change === c ? "ring-2 ring-brand" : ""}`}>
            <div className="text-xs text-ink-soft">{c}</div><div className="mt-1 text-2xl font-semibold">{count(c)}</div>
          </button>
        ))}
        <button onClick={() => setReviewOnly(!reviewOnly)} aria-pressed={reviewOnly}
          className={`card px-4 py-3 text-left transition hover:ring-2 hover:ring-brand ${reviewOnly ? "ring-2 ring-brand" : ""}`}>
          <div className="text-xs text-ink-soft">Needs human review</div><div className="mt-1 text-2xl font-semibold">{OPPORTUNITIES.filter((o) => o.ai.needsReview).length}</div>
        </button>
      </div>

      <div className="card flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="f-change" className="text-sm font-semibold">Change status</label>
          <select id="f-change" value={change} onChange={(e) => setChange(e.target.value as Change | "")} className="rounded-md border border-line px-3 py-2">
            <option value="">All</option>{["New", "Changed", "Unchanged", "Withdrawn"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-src" className="text-sm font-semibold">Source</label>
          <select id="f-src" value={source} onChange={(e) => setSource(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">All sources</option>{sources.map((s) => <option key={s} value={s}>{sourceById(s)?.organisation ?? s}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={reviewOnly} onChange={(e) => setReviewOnly(e.target.checked)} className="h-4 w-4" /> Needs review only
        </label>
        <span className="pb-2 text-sm text-ink-soft">Showing {rows.length} of {OPPORTUNITIES.length}</span>
        {(change || source || reviewOnly) && (
          <button onClick={() => { setChange(""); setSource(""); setReviewOnly(false); }} className="pb-2 text-sm text-brand underline">Clear filters</button>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {rows.map((o) => {
          const src = sourceById(o.sourceId);
          const isOpen = open === o.id;
          return (
            <li key={o.id} className="card p-0">
              <button onClick={() => setOpen(isOpen ? null : o.id)} aria-expanded={isOpen} className="flex w-full flex-col gap-2 p-5 text-left hover:bg-canvas/60 sm:flex-row sm:items-start sm:justify-between">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CHANGE_STYLE[o.changeStatus]}`}>{o.changeStatus}</span>
                    {o.ai.needsReview && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Needs review</span>}
                    {o.duplicateOf && <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-semibold text-purple-900">Possible duplicate of {o.duplicateOf}</span>}
                    <span className="text-xs text-ink-soft">{o.id}</span>
                  </span>
                  <span className="mt-1 block text-base font-semibold">{o.title}</span>
                  <span className="block text-sm text-ink-soft">{o.buyer} · {o.country} · {o.sector} · {o.type}</span>
                </span>
                <span className="shrink-0 text-sm sm:text-right">
                  <span className="block">Closes <b>{formatDate(o.closingDateTime)}</b></span>
                  <span className="block text-ink-soft"><Money v={o.estimatedValue} cur={o.currency} inline /></span>
                  <span className="block text-xs text-ink-soft">Source: {src?.organisation ?? o.sourceId}</span>
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-line px-5 py-4 text-sm">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h3 className="font-semibold">Source traceability</h3>
                      <dl className="mt-2 grid grid-cols-[140px_1fr] gap-x-3 gap-y-1">
                        <dt className="text-ink-soft">Source</dt><dd>{src?.organisation} ({o.sourceId})</dd>
                        <dt className="text-ink-soft">Source reference</dt><dd className="font-mono text-xs">{o.sourceRef}</dd>
                        <dt className="text-ink-soft">Source link</dt><dd><a href={o.sourceUrl} target="_blank" rel="noreferrer" className="break-all text-brand underline">{o.sourceUrl}</a></dd>
                        <dt className="text-ink-soft">Retrieved</dt><dd>{fmtTime(o.retrievedAt)}</dd>
                        <dt className="text-ink-soft">Published</dt><dd>{formatDate(o.publishedDate)}</dd>
                        <dt className="text-ink-soft">Change detected</dt><dd>{o.changeStatus}</dd>
                      </dl>
                    </div>
                    <div>
                      <h3 className="font-semibold">Documents retrieved</h3>
                      <ul className="mt-2 space-y-2">
                        {o.documents.map((d) => (
                          <li key={d.hash} className="rounded-md border border-line px-3 py-2">
                            <div className="font-semibold">{d.name}</div>
                            <div className="font-mono text-xs text-ink-soft">{d.hash}</div>
                            <div className="text-xs text-ink-soft">Stored as evidence · scanned clean · retrieved {fmtTime(d.retrieved)}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {o.duplicateOf && (
                    <p className="mt-3 rounded-md bg-purple-50 px-3 py-2">
                      Matched to {o.duplicateOf} on buyer, title, closing date and document fingerprint. The analyst confirms or rejects the merge.
                    </p>
                  )}
                  {o.changeStatus === "Withdrawn" && <p className="mt-3 rounded-md bg-gray-100 px-3 py-2">The buyer withdrew this notice. The record is kept and closed, not deleted.</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/discovery/detail?id=${o.id}`} className="btn-primary">Open AI extraction →</Link>
                    <a href={o.sourceUrl} target="_blank" rel="noreferrer" className="btn-secondary">View original notice</a>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <section className="card" aria-labelledby="awd-h">
        <h2 id="awd-h" className="text-lg font-semibold">Award notices and cancellations</h2>
        <p className="mt-1 text-sm text-ink-soft">The bot also captures award notices (who won a tender and the price) and cancellations (the buyer cancelled the tender). Notices that match one of our tenders update its record; the rest are kept for market insight. All are counted on the Dashboard.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm" data-nosort>
            <thead className="text-xs text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2">Type</th>
                <th scope="col" className="px-3 py-2">Notice</th>
                <th scope="col" className="px-3 py-2">Date</th>
                <th scope="col" className="px-3 py-2">Awarded to</th>
                <th scope="col" className="px-3 py-2">Value</th>
                <th scope="col" className="px-3 py-2">Our tender</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {NOTICES.map((n) => (
                <tr key={n.id} className="align-top">
                  <td className="whitespace-nowrap px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${n.type === "Award" ? "bg-green-100 text-green-900" : "bg-gray-200 text-gray-800"}`}>{n.type === "Award" ? "Award notice" : "Cancellation"}</span></td>
                  <th scope="row" className="px-3 py-2 text-left font-normal">
                    <div className="font-semibold">{n.title}</div>
                    <div className="text-xs text-ink-soft">{sourceById(n.sourceId)?.organisation ?? n.sourceId} · {n.ref} · {n.country}</div>
                    <div className="mt-0.5 text-xs text-ink-soft">{n.note}</div>
                  </th>
                  <td className="whitespace-nowrap px-3 py-2">{new Date(n.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</td>
                  <td className="px-3 py-2">{n.awardedTo ?? "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2">{n.value != null ? <Money v={n.value} cur={n.currency} /> : "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2">{n.linkedTender ? <Link href="/tenders" className="text-brand underline">{n.linkedTender}</Link> : "Not bid"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="skp-h">
        <h2 id="skp-h" className="text-lg font-semibold">Skipped by the country scope</h2>
        <p className="mt-1 text-sm text-ink-soft">The last scan also found these notices. They are outside the country scope (now: {scopeLabel(scope)}, plus regional notices that cover FSM), so they were not registered or sent for AI extraction. Other Micronesian countries are switched on later in Configuration.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm" data-nosort>
            <thead className="text-xs text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2" style={{ width: "40%" }}>Notice</th>
                <th scope="col" className="px-3 py-2" style={{ width: "16%" }}>Country</th>
                <th scope="col" className="px-3 py-2" style={{ width: "12%" }}>Found</th>
                <th scope="col" className="px-3 py-2">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SKIPPED.map((n) => {
                const st = scopeOf(n.country, scope);
                return (
                  <tr key={n.id} className="align-top">
                    <th scope="row" className="px-3 py-2 text-left font-normal">
                      <div className="font-semibold">{n.title}</div>
                      <div className="text-xs text-ink-soft">{sourceById(n.sourceId)?.organisation ?? n.sourceId} · {n.ref}</div>
                    </th>
                    <td className="px-3 py-2">{n.country}</td>
                    <td className="whitespace-nowrap px-3 py-2">{formatDate(n.date)}</td>
                    <td className="px-3 py-2">
                      {st === "now" ? (
                        <><span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-900">In scope now</span><span className="mt-1 block text-xs text-ink-soft">{n.country} was switched on in Configuration. The notice is picked up at the next nightly scan (02:00).</span></>
                      ) : st === "later" ? (
                        <><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Micronesia – switch on later</span><span className="mt-1 block text-xs text-ink-soft">Not registered. {n.country} is not switched on yet.</span></>
                      ) : (
                        <><span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-800">Outside the Micronesian region</span><span className="mt-1 block text-xs text-ink-soft">Not registered.</span></>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
