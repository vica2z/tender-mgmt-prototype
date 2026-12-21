"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRole } from "@/components/RoleProvider";
import { PageHeader } from "@/components/PageHeader";
import { canSee, type RoleId } from "@/lib/roles";
import { AUDIT, LIBRARY, OPPORTUNITIES, SOURCES, canSeeDoc, formatDate, type TenderStatus } from "@/lib/data";
import { statusLabel, statusGate } from "@/lib/gates";
import { normCur, rateOf, useFx, type FxVersion } from "@/lib/fx";

/* ---------- Tasks per role ---------- */
type Task = { label: string; detail: string; href: string };

function tasksFor(role: RoleId, fx: FxVersion): Task[] {
  const by = (s: TenderStatus) => OPPORTUNITIES.filter((o) => o.status === s);
  switch (role) {
    case "analyst":
      return [
        ...OPPORTUNITIES.filter((o) => o.ai.needsReview && ["Discovered", "Extracted"].includes(o.status)).slice(0, 3)
          .map((o) => ({ label: `Review AI extraction: ${o.title}`, detail: `${o.id} · confidence ${Math.round(o.ai.confidence * 100)}%${o.missingFields.length ? ` · ${o.missingFields.length} field(s) not stated` : ""}`, href: "/discovery" })),
        ...by("Analyst Review").map((o) => ({ label: `Finish review and submit: ${o.title}`, detail: `${o.id} · closes ${formatDate(o.closingDateTime)}`, href: "/screening" })),
        ...by("Go").map((o) => ({ label: `Prepare bid: ${o.title}`, detail: `${o.id} · approved by committee`, href: "/workspaces" })),
      ];
    case "committee":
      return [
        ...by("Committee Review").map((o) => ({ label: `Decide bid / no-bid: ${o.title}`, detail: `${o.id} · closes ${formatDate(o.closingDateTime)}`, href: "/committee" })),
        ...by("Hold").map((o) => ({ label: `Qualify Further due for review: ${o.title}`, detail: `${o.id}`, href: "/committee" })),
      ];
    case "owner": {
      // A tender value in a currency with no approved rate has no USD equivalent until the rate is added.
      const valued = OPPORTUNITIES.filter((o) => o.estimatedValue != null);
      const noRate = Array.from(new Set(valued.map((o) => normCur(o.currency)))).filter((c) => !rateOf(fx, c));
      return [
        ...noRate.map((c) => {
          const ids = valued.filter((o) => normCur(o.currency) === c).map((o) => o.id);
          return { label: `Add an exchange rate for ${c}`, detail: `${ids.join(", ")} ${ids.length > 1 ? "have" : "has"} no USD value until a rate is approved`, href: "/config#fx" };
        }),
        { label: "Review scoring weights and thresholds", detail: "Rules v1.1 · approved 21 Dec 2026", href: "/config" },
        ...SOURCES.filter((s) => s.priority === "Hold").map((s) => ({ label: `Confirm source on hold: ${s.id}`, detail: s.organisation, href: "/sources" })),
        { label: "Check pipeline and win rate", detail: "Monthly business review", href: "/dashboard" },
      ];
    }
    case "it":
      return [
        ...SOURCES.filter((s) => s.health === "Degraded" || s.health === "Suspended").map((s) => ({ label: `Connector ${s.health.toLowerCase()}: ${s.id}`, detail: s.organisation, href: "/sources" })),
        { label: "Action pending access requests", detail: "Owner-approved requests waiting for IT", href: "/access" },
        { label: "Quarterly access review", detail: "Highly Restricted libraries", href: "/audit" },
      ];
    case "staff":
      return [
        { label: "Browse the Readiness Library", detail: "Approved templates, policies and evidence", href: "/library" },
        { label: "Check your access requests", detail: "See status and expiry dates", href: "/access" },
      ];
  }
}

/* ---------- Quick links per role ---------- */
const QUICK: { label: string; href: string }[] = [
  { label: "Discovery feed", href: "/discovery" },
  { label: "Tender register", href: "/tenders" },
  { label: "Committee queue", href: "/committee" },
  { label: "Bid workspaces", href: "/workspaces" },
  { label: "Readiness Library", href: "/library" },
  { label: "Request access", href: "/access" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Requirement coverage", href: "/coverage" },
];

const PIPELINE: { label: string; statuses: TenderStatus[] }[] = [
  { label: "Gate 1 · Intake", statuses: ["Discovered", "Extracted"] },
  { label: "Gate 2 · Qualification", statuses: ["Screened"] },
  { label: "Gate 3 · Bid / No-Bid", statuses: ["Analyst Review", "Committee Review"] },
  { label: "Qualify Further", statuses: ["Hold"] },
  { label: "Gates 4–9 · In bid", statuses: ["Go", "Pursuit"] },
  { label: "No-Bid / Closed", statuses: ["No-Go", "Closed"] },
];

export default function HomePage() {
  const { role } = useRole();
  const [q, setQ] = useState("");
  const fx = useFx();

  const results = useMemo(() => {
    if (!role || q.trim().length < 2) return null;
    const t = q.trim().toLowerCase();
    const tenders = canSee(role.id, "/tenders")
      ? OPPORTUNITIES.filter((o) => [o.id, o.title, o.buyer, o.country, o.sector].join(" ").toLowerCase().includes(t)).slice(0, 6)
      : [];
    const docs = LIBRARY.documents
      .filter((d) => canSeeDoc(role.id, d)) // security trimming: hidden titles never appear
      .filter((d) => [d.title, d.type, d.businessUnit, ...d.keywords].join(" ").toLowerCase().includes(t))
      .slice(0, 6);
    return { tenders, docs };
  }, [q, role]);

  if (!role) return null;
  const tasks = tasksFor(role.id, fx);
  const quick = QUICK.filter((l) => canSee(role.id, l.href));
  const recent = LIBRARY.documents.filter((d) => canSeeDoc(role.id, d) && d.status === "Approved").slice(-5).reverse();
  const showPipeline = canSee(role.id, "/tenders");

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={`Welcome, ${role.person.split(" ")[0]}`} subtitle={`${role.name} · ${role.description}`} />

      {/* Search */}
      <section className="card" aria-labelledby="search-h">
        <label id="search-h" htmlFor="global-search" className="text-base font-semibold">Search</label>
        <input
          id="global-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={showPipeline ? "Search tenders and documents, e.g. solar, TND-2026-002, policy" : "Search documents, e.g. policy, template"}
          className="mt-2 w-full rounded-md border border-line px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand"
        />
        {results && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {showPipeline && (
              <div>
                <h3 className="text-sm font-semibold">Tenders ({results.tenders.length})</h3>
                <ul className="mt-2 divide-y divide-line">
                  {results.tenders.map((o) => (
                    <li key={o.id} className="py-2 text-sm">
                      <Link href="/tenders" className="font-semibold text-brand hover:underline">{o.title}</Link>
                      <div className="text-xs text-ink-soft">{o.id} · {o.buyer} · {statusLabel(o.status)}</div>
                    </li>
                  ))}
                  {!results.tenders.length && <li className="py-2 text-sm text-ink-soft">No tenders found.</li>}
                </ul>
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold">Documents ({results.docs.length})</h3>
              <ul className="mt-2 divide-y divide-line">
                {results.docs.map((d) => (
                  <li key={d.id} className="py-2 text-sm">
                    <Link href="/library" className="font-semibold text-brand hover:underline">{d.title}</Link>
                    <div className="text-xs text-ink-soft">{d.businessUnit} · {d.type} · {d.classification}</div>
                  </li>
                ))}
                {!results.docs.length && <li className="py-2 text-sm text-ink-soft">No documents you can access match this search.</li>}
              </ul>
            </div>
          </div>
        )}
        <p className="mt-3 text-xs text-ink-soft">Search only shows what your role may see. Restricted titles never appear.</p>
      </section>

      {/* Pipeline */}
      {showPipeline && (
        <section aria-labelledby="pipe-h">
          <h2 id="pipe-h" className="mb-2 text-base font-semibold">Tender pipeline</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {PIPELINE.map((p) => (
              <Link key={p.label} href="/tenders" className="card px-4 py-3 transition hover:ring-2 hover:ring-brand">
                <div className="text-xs text-ink-soft">{p.label}</div>
                <div className="mt-1 text-2xl font-semibold">{OPPORTUNITIES.filter((o) => p.statuses.includes(o.status)).length}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Tasks */}
        <section className="card lg:col-span-2" aria-labelledby="tasks-h">
          <h2 id="tasks-h" className="text-base font-semibold">My tasks ({tasks.length})</h2>
          <ul className="mt-2 divide-y divide-line">
            {tasks.map((t) => (
              <li key={t.label}>
                <Link href={t.href} className="flex items-center justify-between gap-3 py-3 hover:bg-canvas">
                  <span>
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className="block text-xs text-ink-soft">{t.detail}</span>
                  </span>
                  <span className="text-brand" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Quick links */}
        <section className="card" aria-labelledby="quick-h">
          <h2 id="quick-h" className="text-base font-semibold">Quick links</h2>
          <ul className="mt-2 grid gap-2">
            {quick.map((l) => (
              <li key={l.href}><Link href={l.href} className="btn-secondary w-full justify-start">{l.label}</Link></li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recently updated */}
        <section className="card" aria-labelledby="recent-h">
          <h2 id="recent-h" className="text-base font-semibold">Recently updated documents</h2>
          <ul className="mt-2 divide-y divide-line">
            {recent.map((d) => (
              <li key={d.id} className="py-2 text-sm">
                <Link href="/library" className="font-semibold text-brand hover:underline">{d.title}</Link>
                <div className="text-xs text-ink-soft">{d.businessUnit} · v{d.version}</div>
              </li>
            ))}
          </ul>
        </section>

        {/* Recent activity */}
        <section className="card" aria-labelledby="act-h">
          <h2 id="act-h" className="text-base font-semibold">Recent activity</h2>
          <ul className="mt-2 divide-y divide-line">
            {AUDIT.slice(0, 5).map((a) => (
              <li key={a.id} className="py-2 text-sm">
                <div>{a.detail}</div>
                <div className="text-xs text-ink-soft">{a.actor} · {formatDate(a.at)}</div>
              </li>
            ))}
          </ul>
        </section>

        {/* Access guidance + owner contacts */}
        <section className="card" aria-labelledby="help-h">
          <h2 id="help-h" className="text-base font-semibold">Need access?</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>Open the document link.</li>
            <li>If you see “Access denied”, click “Request access”.</li>
            <li>Give your business reason.</li>
            <li>The document owner approves; IT grants access.</li>
          </ol>
          <h3 className="mt-4 text-sm font-semibold">Library owners</h3>
          <ul className="mt-1 space-y-1 text-xs text-ink-soft">
            {LIBRARY.libraries.map((l) => <li key={l.id}>{l.name}: {l.owner}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
