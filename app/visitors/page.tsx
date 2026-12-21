"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ROLES, labelFor } from "@/lib/roles";
import type { Visit } from "@/lib/visitLog";

// Private visitor log: who opened the prototype, from where, with which browser, when, and which panels they viewed.
// Not in the menu. Open /visitors and enter the key set in Vercel as VISITOR_LOG_KEY.

const KEY_STORE = "tmp-visitor-key";
type Storage = "redis" | "memory" | "none";

const SUB_PAGES: Record<string, string> = {
  "/": "Sign-in page",
  "/discovery/detail": "Opportunity detail",
  "/screening/report": "Draft report",
  "/tenders/review": "Analyst review",
  "/library/browse": "Library browse",
};
const panelOf = (p: string) => SUB_PAGES[p] ?? (labelFor(p) === "Page" ? p : labelFor(p));
const roleOf = (id: string | null) => (id ? ROLES.find((r) => r.id === id)?.name ?? id : "Not signed in");

let names: Intl.DisplayNames | null = null;
const countryName = (cc: string) => {
  if (!cc) return "";
  try { names ??= new Intl.DisplayNames(["en"], { type: "region" }); return names.of(cc) ?? cc; } catch { return cc; }
};
const placeOf = (v: Visit) => [v.city, v.region, countryName(v.country)].filter(Boolean).join(", ") || "Not known";

const when = (iso: string, timeZone?: string) => {
  const o: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" };
  try { return new Date(iso).toLocaleString("en-GB", timeZone ? { ...o, timeZone } : o); } catch { return new Date(iso).toLocaleString("en-GB", o); }
};
// The browser's own time zone is the most accurate; the IP's zone is shown too when it differs (for example behind a VPN).
const clock = (iso: string, timeZone: string) => {
  try { return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone }); } catch { return ""; }
};
const theirTime = (v: Visit) => {
  const tz = v.tz || v.ipTz;
  if (!tz) return "—";
  // Browsers sometimes use older names for the same zone (Asia/Calcutta, Pacific/Ponape), so compare the clock, not the name.
  const ipNote = v.tz && v.ipTz && clock(v.at, v.ipTz) !== clock(v.at, v.tz) ? ` (IP zone: ${v.ipTz})` : "";
  return `${clock(v.at, tz) || "—"} · ${tz}${ipNote}`;
};
const ago = (iso: string) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} days ago`;
};
const duration = (ms: number | undefined) =>
  ms == null ? "—" : ms < 1000 ? "under 1 s" : ms < 60_000 ? `${Math.round(ms / 1000)} s` : ms >= 30 * 60_000 ? "30+ min" : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;

export default function VisitorsPage() {
  const [key, setKey] = useState("");
  const [typed, setTyped] = useState("");
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [storage, setStorage] = useState<Storage>("redis");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [who, setWho] = useState("");
  const [hideMine, setHideMine] = useState(false);
  const [limit, setLimit] = useState(300);
  const [confirmClear, setConfirmClear] = useState(false);
  const [myId, setMyId] = useState("");
  const [noTrack, setNoTrack] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async (k: string) => {
    if (!k) return;
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/visits", { headers: { "x-visitor-key": k }, cache: "no-store" });
      if (r.ok) {
        const d = (await r.json()) as { storage: Storage; visits: Visit[] };
        setVisits(d.visits); setStorage(d.storage); setKey(k);
        try { sessionStorage.setItem(KEY_STORE, k); } catch {}
      } else {
        const e = ((await r.json().catch(() => ({}))) as { error?: string }).error;
        setVisits(null); setKey("");
        try { sessionStorage.removeItem(KEY_STORE); } catch {}
        setError(e === "no-key" ? "The visitor log is not switched on yet: VISITOR_LOG_KEY is not set in Vercel. Add it under Settings → Environment Variables, then redeploy."
          : e === "wrong-key" ? "That key is not right."
          : "The visitor log could not be read from storage. Check the Upstash Redis database in Vercel and try again.");
      }
    } catch {
      setError("The visitor log could not be reached. Check your connection and try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    try {
      setMyId(localStorage.getItem("tmp-visitor-id") ?? "");
      setNoTrack(localStorage.getItem("tmp-no-track") === "1");
      const k = sessionStorage.getItem(KEY_STORE);
      if (k) load(k);
    } catch {}
  }, [load]);

  const toggleTrack = (off: boolean) => {
    setNoTrack(off);
    try { if (off) localStorage.setItem("tmp-no-track", "1"); else localStorage.removeItem("tmp-no-track"); } catch {}
  };

  const clearLog = async () => {
    const r = await fetch("/api/visits", { method: "DELETE", headers: { "x-visitor-key": key } });
    setConfirmClear(false);
    if (r.ok) { setMsg("The visitor log was cleared."); load(key); } else setError("The visitor log could not be cleared.");
  };

  const all = visits ?? [];
  // Time on page: from one page view to the next in the same browser tab.
  const timeOnPage = useMemo(() => {
    const out = new Map<Visit, number>();
    const bySession = new Map<string, Visit[]>();
    for (const v of all) bySession.set(v.sid, [...(bySession.get(v.sid) ?? []), v]);
    for (const list of Array.from(bySession.values())) {
      const s = list.slice().sort((a, b) => a.at.localeCompare(b.at));
      s.forEach((v, i) => { if (i < s.length - 1) out.set(v, new Date(s[i + 1].at).getTime() - new Date(v.at).getTime()); });
    }
    return out;
  }, [all]);

  const people = useMemo(() => {
    const m = new Map<string, Visit[]>();
    for (const v of all) m.set(v.vid || v.ip, [...(m.get(v.vid || v.ip) ?? []), v]);
    return Array.from(m.entries()).map(([id, list]) => {
      const latest = list[0]; // newest first
      return {
        id,
        first: list[list.length - 1].at,
        last: latest.at,
        ips: Array.from(new Set(list.map((v) => v.ip).filter(Boolean))),
        place: placeOf(latest),
        browser: `${latest.browser} · ${latest.os} · ${latest.device}`,
        sessions: new Set(list.map((v) => v.sid)).size,
        views: list.length,
        roles: Array.from(new Set(list.filter((v) => v.role).map((v) => roleOf(v.role)))),
        panels: Array.from(new Set(list.map((v) => panelOf(v.path)))),
      };
    });
  }, [all]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter((v) =>
      (!who || (v.vid || v.ip) === who) &&
      (!hideMine || !myId || v.vid !== myId) &&
      (!t || [v.ip, placeOf(v), panelOf(v.path), v.path, v.query, roleOf(v.role), v.vid, v.browser, v.os, v.device].join(" ").toLowerCase().includes(t)));
  }, [all, q, who, hideMine, myId]);

  const topPanels = useMemo(() => {
    const c = new Map<string, number>();
    for (const v of shown) c.set(panelOf(v.path), (c.get(panelOf(v.path)) ?? 0) + 1);
    return Array.from(c.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [shown]);

  const exportCsv = () => {
    const head = ["Time (UTC)", "Visitor", "Session", "Role", "Panel", "Path", "Query", "Time on page", "IP address", "City", "Region", "Country", "IP time zone", "Browser time zone", "Browser", "Operating system", "Device", "Language", "Screen", "Came from", "User agent"];
    const rows = shown.map((v) => [v.at, v.vid, v.sid, roleOf(v.role), panelOf(v.path), v.path, v.query, duration(timeOnPage.get(v)), v.ip, v.city, v.region, countryName(v.country), v.ipTz, v.tz, v.browser, v.os, v.device, v.lang, v.screen, v.ref, v.ua]);
    const csv = [head, ...rows].map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `prototype-visitors-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  };

  const countries = new Set(all.map((v) => v.country).filter(Boolean)).size;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-12 items-center justify-between bg-brand px-4 text-white">
        <span className="font-semibold">Tender Management · Visitor log</span>
        <Link href="/" className="text-sm text-white underline">Open the prototype</Link>
      </header>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Visitor log</h1>
          <p className="mt-1 max-w-4xl text-sm text-ink-soft">Who opens the prototype: IP address, approximate location from the IP, browser, time and the panels they view. This page is not in the menu, and only someone with the visitor-log key can read it.</p>
        </div>

        {!key ? (
          <form onSubmit={(e) => { e.preventDefault(); load(typed.trim()); }} className="card flex max-w-xl flex-col gap-3" aria-label="Open the visitor log">
            <label htmlFor="vkey" className="text-sm font-semibold">Visitor-log key</label>
            <input id="vkey" type="password" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="rounded-md border border-line px-3 py-2" placeholder="The VISITOR_LOG_KEY value from Vercel" />
            <div className="flex items-center gap-3">
              <button type="submit" disabled={!typed.trim() || loading} className="btn-primary disabled:opacity-50">{loading ? "Opening…" : "Open the log"}</button>
            </div>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </form>
        ) : (
          <>
            {storage !== "redis" && (
              <div role="alert" className={`card text-sm ${storage === "none" ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}>
                {storage === "none" ? (
                  <>
                    <b>Visits are not being saved yet.</b> Connect a free Upstash Redis database to this project in Vercel (Marketplace → Upstash → Redis, then connect it to the project), and redeploy. Vercel then adds KV_REST_API_URL and KV_REST_API_TOKEN, and visits are saved from that moment.
                  </>
                ) : (
                  <><b>Testing mode.</b> No database is connected, so visits are kept in this server’s memory only and are lost when it restarts.</>
                )}
              </div>
            )}
            {msg && <div role="status" className="card border border-green-600/40 bg-green-50 text-sm font-semibold text-green-900">{msg}</div>}
            {error && <div role="alert" className="card border border-red-300 bg-red-50 text-sm text-red-900">{error}</div>}

            <div className="card flex flex-wrap items-center gap-2">
              <button onClick={() => { setMsg(""); load(key); }} disabled={loading} className="btn-secondary disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
              <button onClick={exportCsv} disabled={!shown.length} className="btn-secondary disabled:opacity-50">Export to CSV</button>
              {confirmClear ? (
                <>
                  <button onClick={clearLog} className="btn border border-transparent bg-red-700 text-white hover:bg-red-800">Delete all {all.length} visits</button>
                  <button onClick={() => setConfirmClear(false)} className="btn-secondary">Cancel</button>
                </>
              ) : (
                <button onClick={() => { setMsg(""); setConfirmClear(true); }} disabled={!all.length} className="btn-secondary disabled:opacity-50">Clear log</button>
              )}
              <button onClick={() => { try { sessionStorage.removeItem(KEY_STORE); } catch {} setKey(""); setVisits(null); setTyped(""); }} className="btn-subtle">Close the log</button>
              <label className="ml-auto flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4" checked={noTrack} onChange={(e) => toggleTrack(e.target.checked)} />
                Don’t track this browser {myId && <span className="text-xs text-ink-soft">({myId})</span>}
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {[
                { l: "Page views", v: String(all.length) },
                { l: "Visitors (browsers)", v: String(people.length) },
                { l: "Sessions (tabs)", v: String(new Set(all.map((v) => v.sid)).size) },
                { l: "Countries", v: String(countries) },
                { l: "Last visit", v: all.length ? ago(all[0].at) : "—" },
              ].map((t) => (
                <div key={t.l} className="card px-4 py-3"><div className="text-xs text-ink-soft">{t.l}</div><div className="mt-1 text-2xl font-semibold">{t.v}</div></div>
              ))}
            </div>

            <section className="card min-w-0 p-0" aria-labelledby="people-h">
              <h2 id="people-h" className="border-b border-line px-5 py-3 text-base font-semibold">Visitors <span className="text-sm font-normal text-ink-soft">· one row per browser · click a row to see only that visitor</span></h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left text-sm">
                  <thead className="text-xs text-ink-soft">
                    <tr>
                      <th scope="col" className="px-4 py-2">Visitor</th>
                      <th scope="col" className="px-4 py-2">IP address</th>
                      <th scope="col" className="px-4 py-2">Location (from IP)</th>
                      <th scope="col" className="px-4 py-2">Browser</th>
                      <th scope="col" className="px-4 py-2">First seen</th>
                      <th scope="col" className="px-4 py-2">Last seen</th>
                      <th scope="col" className="px-4 py-2">Sessions · views</th>
                      <th scope="col" className="px-4 py-2">Roles used</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {people.map((p) => (
                      <tr key={p.id} onClick={() => setWho(who === p.id ? "" : p.id)} className={`cursor-pointer align-top hover:bg-canvas ${who === p.id ? "bg-brand-light" : ""}`}>
                        <th scope="row" className="px-4 py-2 text-left font-semibold">
                          {p.id}{p.id === myId && <span className="ml-2 rounded-full bg-canvas px-2 py-0.5 text-xs font-normal text-ink-soft">this browser</span>}
                        </th>
                        <td className="px-4 py-2">{p.ips.join(", ") || "—"}</td>
                        <td className="px-4 py-2">{p.place}</td>
                        <td className="px-4 py-2">{p.browser}</td>
                        <td className="whitespace-nowrap px-4 py-2">{when(p.first)}</td>
                        <td className="whitespace-nowrap px-4 py-2">{when(p.last)}<span className="block text-xs text-ink-soft">{ago(p.last)}</span></td>
                        <td className="px-4 py-2">{p.sessions} · {p.views}</td>
                        <td className="px-4 py-2">{p.roles.join(", ") || <span className="text-ink-soft">Did not sign in</span>}</td>
                      </tr>
                    ))}
                    {!people.length && <tr><td colSpan={8} className="px-4 py-4 text-ink-soft">No visits yet. Visits appear here as soon as someone opens the prototype.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card" aria-labelledby="top-h">
              <h2 id="top-h" className="text-base font-semibold">Most viewed panels</h2>
              <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {topPanels.map(([name, n]) => (
                  <li key={name}>
                    <div className="flex justify-between gap-2"><span>{name}</span><b>{n}</b></div>
                    <div className="mt-1 h-2 rounded-full bg-canvas" aria-hidden="true"><div className="h-2 rounded-full bg-brand" style={{ width: `${(n / (topPanels[0]?.[1] || 1)) * 100}%` }} /></div>
                  </li>
                ))}
                {!topPanels.length && <li className="text-ink-soft">No data yet.</li>}
              </ul>
            </section>

              <section className="card min-w-0 p-0" aria-labelledby="views-h">
                <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-3">
                  <h2 id="views-h" className="mr-auto text-base font-semibold">Panels viewed, newest first</h2>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="vq" className="text-xs font-semibold">Search</label>
                    <input id="vq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="IP, city, country, panel, role" className="w-64 rounded-md border border-line px-3 py-1.5" />
                  </div>
                  <label className="flex items-center gap-2 pb-1.5 text-sm"><input type="checkbox" className="h-4 w-4" checked={hideMine} onChange={(e) => setHideMine(e.target.checked)} />Hide this browser</label>
                  {who && <button onClick={() => setWho("")} className="btn-secondary">Show all visitors</button>}
                  <span className="pb-1.5 text-xs text-ink-soft">Showing {Math.min(limit, shown.length)} of {shown.length}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1100px] text-left text-sm">
                    <thead className="text-xs text-ink-soft">
                      <tr>
                        <th scope="col" className="px-4 py-2">Time (your time)</th>
                        <th scope="col" className="px-4 py-2">Their local time</th>
                        <th scope="col" className="px-4 py-2">Visitor</th>
                        <th scope="col" className="px-4 py-2">Role</th>
                        <th scope="col" className="px-4 py-2">Panel</th>
                        <th scope="col" className="px-4 py-2">Time on page</th>
                        <th scope="col" className="px-4 py-2">IP · location</th>
                        <th scope="col" className="px-4 py-2">Browser</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {shown.slice(0, limit).map((v, i) => (
                        <tr key={`${v.at}-${v.sid}-${i}`} className="align-top">
                          <td className="whitespace-nowrap px-4 py-2">{when(v.at)}</td>
                          <td className="px-4 py-2 text-xs">{theirTime(v)}</td>
                          <td className="whitespace-nowrap px-4 py-2">{v.vid}<span className="block text-xs text-ink-soft">{v.sid}</span></td>
                          <td className="px-4 py-2">{roleOf(v.role)}</td>
                          <th scope="row" className="px-4 py-2 text-left font-semibold">{panelOf(v.path)}{v.query && <span className="block text-xs font-normal text-ink-soft">{v.query.replace(/^\?/, "")}</span>}</th>
                          <td className="whitespace-nowrap px-4 py-2">{duration(timeOnPage.get(v))}</td>
                          <td className="px-4 py-2">{v.ip || "—"}<span className="block text-xs text-ink-soft">{placeOf(v)}</span></td>
                          <td className="px-4 py-2">{v.browser}<span className="block text-xs text-ink-soft">{v.os} · {v.device} · {v.screen} · {v.lang}</span></td>
                        </tr>
                      ))}
                      {!shown.length && <tr><td colSpan={8} className="px-4 py-4 text-ink-soft">No page views match.</td></tr>}
                    </tbody>
                  </table>
                </div>
                {shown.length > limit && <div className="border-t border-line px-5 py-3"><button onClick={() => setLimit(limit + 300)} className="btn-secondary">Show more</button></div>}
              </section>
              <p className="text-xs text-ink-soft">Location comes from the IP address and is approximate (city level). Time on page runs from one page view to the next in the same tab; the last page of a visit shows “—”. The log keeps the latest 5,000 page views.</p>
          </>
        )}
      </main>
    </div>
  );
}
