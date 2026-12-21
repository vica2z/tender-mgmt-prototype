"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { SCAN_PROFILE, PROFILE_KEYWORDS } from "@/lib/scanProfile";
import { scopeLabel, scopeOf, useScope } from "@/lib/scope";
import SKIPPED from "@/data/skipped.json";
import { SOURCES, type Health, type Priority, type Source } from "@/lib/data";

const HEALTH_STYLE: Record<Health, string> = {
  Active: "bg-green-100 text-green-900",
  Degraded: "bg-amber-100 text-amber-900",
  Suspended: "bg-red-100 text-red-900",
  Retired: "bg-gray-200 text-gray-800",
};
const PRIORITY_STYLE: Record<Priority, string> = {
  High: "bg-brand-light text-brand",
  Standard: "bg-canvas text-ink",
  Low: "bg-canvas text-ink-soft",
  Hold: "bg-gray-200 text-gray-800",
};

type ScanResult = { at: string; scanned: number; found: number; newItems: number; skipped: { id: string; reason: string }[]; outOfScope: number };

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

export default function SourcesPage() {
  const { role } = useRole();
  const [group, setGroup] = useState("");
  const [priority, setPriority] = useState("");
  const [health, setHealth] = useState("");
  const [mvpOnly, setMvpOnly] = useState(false);
  const [rows, setRows] = useState<Source[]>(SOURCES);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const scope = useScope();

  const groups = Array.from(new Set(SOURCES.map((s) => s.group)));
  const shown = useMemo(
    () => rows.filter((s) => (!group || s.group === group) && (!priority || s.priority === priority) && (!health || s.health === health) && (!mvpOnly || s.mvp)),
    [rows, group, priority, health, mvpOnly],
  );

  if (role && !canSee(role.id, "/sources")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Source catalogue" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const canScan = role?.id === "analyst" || role?.id === "it";

  const runScan = () => {
    setScanning(true);
    setResult(null);
    setTimeout(() => {
      const now = new Date().toISOString();
      const targets = rows.filter((s) => s.mvp);
      const skipped = targets.filter((s) => s.health !== "Active").map((s) => ({ id: s.id, reason: `${s.health} – not scanned` }));
      let found = 0;
      const next = rows.map((s) => {
        if (!s.mvp || s.health !== "Active") return s;
        const n = 1 + Math.floor(Math.random() * 4);
        found += n;
        return { ...s, lastScan: now, itemsLastScan: n };
      });
      setRows(next);
      const outOfScope = SKIPPED.filter((n) => scopeOf(n.country, scope) !== "now").length;
      const res = { at: now, scanned: targets.length - skipped.length, found, newItems: Math.max(1, Math.round(found * 0.4)), skipped, outOfScope };
      setResult(res);
      try { sessionStorage.setItem("tmp-last-scan", JSON.stringify(res)); } catch {}
      setScanning(false);
    }, 1400);
  };

  const count = (h: Health) => SOURCES.filter((s) => s.health === h).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Source catalogue" subtitle="Approved external tender portals. Only sources listed here are scanned." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { l: "Approved sources", v: SOURCES.length },
          { l: "In MVP", v: SOURCES.filter((s) => s.mvp).length },
          { l: "Active", v: count("Active") },
          { l: "Degraded / Suspended", v: count("Degraded") + count("Suspended") },
          { l: "On hold", v: SOURCES.filter((s) => s.priority === "Hold").length },
        ].map((t) => (
          <div key={t.l} className="card px-4 py-3"><div className="text-xs text-ink-soft">{t.l}</div><div className="mt-1 text-2xl font-semibold">{t.v}</div></div>
        ))}
      </div>

      <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="scan-h">
        <div>
          <h2 id="scan-h" className="text-base font-semibold">Run a scan</h2>
          <p className="text-sm text-ink-soft">Scans the active MVP sources now: World Bank, ADB, UN and SPC. Scheduled scans run daily overnight at 02:00 (FSMPC time), when the office is empty. Scans run in Azure, not on the office network.</p>
        </div>
        {canScan ? (
          <button onClick={runScan} disabled={scanning} className="btn-primary whitespace-nowrap disabled:opacity-60">
            {scanning ? "Scanning…" : "Run scan now"}
          </button>
        ) : (
          <span className="text-sm text-ink-soft">Only Bid Manager and ITM / FM-CP&T can run a scan.</span>
        )}
      </section>

      {result && (
        <div role="status" className="card border-2 border-green-600/40 bg-green-50">
          <h2 className="font-semibold text-green-900">Scan complete · {fmt(result.at)}</h2>
          <p className="mt-1 text-sm">Scanned {result.scanned} sources · {result.found} items found · {result.newItems} new tenders sent for AI extraction.</p>
          {result.skipped.length > 0 && <p className="mt-1 text-sm">Skipped: {result.skipped.map((s) => `${s.id} (${s.reason})`).join(", ")}.</p>}
          {result.outOfScope > 0 && <p className="mt-1 text-sm">{result.outOfScope} notices outside the country scope ({scopeLabel(scope)}) were skipped and listed in the Discovery feed.</p>}
          <Link href="/discovery" className="btn-primary mt-3">Open Discovery feed →</Link>
        </div>
      )}

      <div className="card flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="f-group" className="text-sm font-semibold">Group</label>
          <select id="f-group" value={group} onChange={(e) => setGroup(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">All groups</option>{groups.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-pri" className="text-sm font-semibold">Priority</label>
          <select id="f-pri" value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">All</option>{["High", "Standard", "Low", "Hold"].map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-health" className="text-sm font-semibold">Health</label>
          <select id="f-health" value={health} onChange={(e) => setHealth(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">All</option>{["Active", "Degraded", "Suspended", "Retired"].map((h) => <option key={h}>{h}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={mvpOnly} onChange={(e) => setMvpOnly(e.target.checked)} className="h-4 w-4" /> MVP sources only
        </label>
        <span className="pb-2 text-sm text-ink-soft">Showing {shown.length} of {rows.length}</span>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className=" text-xs text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3" style={{ width: "26%" }}>Source</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Group</th>
              <th scope="col" className="px-4 py-3" style={{ width: "10%" }}>Priority</th>
              <th scope="col" className="px-4 py-3" style={{ width: "12%" }}>Scan frequency</th>
              <th scope="col" className="px-4 py-3" style={{ width: "11%" }}>Access method</th>
              <th scope="col" className="px-4 py-3" style={{ width: "10%" }}>Health</th>
              <th scope="col" className="px-4 py-3" style={{ width: "17%" }}>Last scan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((s) => (
              <tr key={s.id} className="align-top">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{s.organisation}</span>
                    {s.mvp && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">MVP</span>}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-soft">{s.id} · {s.reference}</div>
                  <div className="mt-0.5 text-xs text-ink-soft">{s.accessNote}</div>
                  {s.mvp && <div className="mt-0.5 text-xs text-ink-soft">Scan profile: FSMPC – {SCAN_PROFILE.length} sector groups, {PROFILE_KEYWORDS} keywords · countries: {scopeLabel(scope)}</div>}
                  <div className="mt-0.5 text-xs text-ink-soft">{s.status} · Terms reviewed: {s.termsReviewed ? "Yes" : "No"} · Owner: {s.owner}</div>
                </th>
                <td className="px-4 py-3">{s.group}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${PRIORITY_STYLE[s.priority]}`}>{s.priority}</span></td>
                <td className="px-4 py-3">{s.scanFrequency}</td>
                <td className="px-4 py-3">{s.accessMethod}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${HEALTH_STYLE[s.health]}`}>{s.health}</span></td>
                <td className="px-4 py-3">
                  <div>{fmt(s.lastScan)}</div>
                  {s.lastScan && <div className="text-xs text-ink-soft">{s.itemsLastScan} item(s)</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="card" aria-labelledby="profile-h">
        <h2 id="profile-h" className="text-lg font-semibold">Scan profile – sectors, countries and keywords</h2>
        <p className="mt-1 text-sm text-ink-soft">Every MVP portal scan uses this FSMPC-approved profile. A tender is kept when it matches a sector or keyword and a country in the scope: FSM first (now: {scopeLabel(scope)}, plus regional notices that cover FSM). The other Micronesian countries are switched on later in Configuration. Changes need Framework Owner (ETP) approval.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm" data-nosort>
            <thead className="text-xs text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2" style={{ width: "24%" }}>Sectors</th>
                <th scope="col" className="px-3 py-2" style={{ width: "28%" }}>Countries</th>
                <th scope="col" className="px-3 py-2">Keywords</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SCAN_PROFILE.map((g) => (
                <tr key={g.sectors} className="align-top">
                  <th scope="row" className="px-3 py-2 text-left font-semibold">{g.sectors}</th>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {g.countries.map((c) => {
                        const st = scopeOf(c, scope);
                        return (
                          <span key={c} title={st === "now" ? "Scanned now" : st === "later" ? "Micronesia – switch on later in Configuration" : "Not scanned – awaiting FSMPC’s decision"}
                            className={`rounded-full px-2 py-0.5 text-xs ${st === "now" ? "bg-green-100 text-green-900" : st === "later" ? "bg-amber-50 text-amber-900" : "bg-gray-200 text-gray-700 line-through"}`}>{c}</span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {g.keywords.map((k) => <span key={k} className="rounded-full bg-canvas px-2 py-0.5 text-xs">{k}</span>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
          <span><span className="rounded-full bg-green-100 px-2 py-0.5 text-green-900">Green</span> scanned now</span>
          <span><span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-900">Amber</span> Micronesia, switched on later</span>
          <span><span className="rounded-full bg-gray-200 px-2 py-0.5 text-gray-700 line-through">Struck through</span> not scanned unless FSMPC keeps it</span>
        </p>
      </section>

      <p className="text-xs text-ink-soft">
        Health rules: a source is marked Degraded after repeated parsing errors and Suspended after repeated sign-in or parsing failures, so it can’t silently stop. Sources on Hold (SEIAPI, DECEM) are not activated until the Framework Owner (ETP) confirms them.
      </p>
    </div>
  );
}
