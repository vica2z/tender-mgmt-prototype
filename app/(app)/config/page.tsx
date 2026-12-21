"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { OPPORTUNITIES, THRESHOLDS, WEIGHTS, formatDate } from "@/lib/data";
import { DEFAULT_SCOPE, FSM_STATES, LATER, NOT_SCANNED_LABELS, scopeLabel, type CountryScope } from "@/lib/scope";
import { CURRENCY_NAMES, FX_SEED, fmtRate, getFxVersions, normCur, saveFxVersions, type FxRate, type FxVersion } from "@/lib/fx";

type Config = {
  weights: Record<keyof typeof WEIGHTS, number>;
  thresholds: { priority: number; standard: number };
  scan: { High: string; Standard: string; Low: string };
  notify: { analystQueue: boolean; committeeQueue: boolean; failuresBeforeEscalation: number; deadlineReminderDays: number };
  /** Micronesian countries switched on for the scan (FSM is always on). */
  countries: CountryScope;
};
type Version = { version: string; config: Config; by: string; at: string; note: string };

const LABEL: Record<keyof typeof WEIGHTS, string> = {
  strategic: "Strategic fit", technical: "Technical capability", commercial: "Commercial attractiveness",
  delivery: "Delivery capacity", partner: "Partner readiness", schedule: "Schedule feasibility",
};
const BASE: Config = {
  weights: { ...WEIGHTS },
  thresholds: { ...THRESHOLDS },
  scan: { High: "Nightly 02:00", Standard: "Nightly 02:00", Low: "Weekly" },
  notify: { analystQueue: true, committeeQueue: true, failuresBeforeEscalation: 3, deadlineReminderDays: 7 },
  countries: { ...DEFAULT_SCOPE },
};
/** Versions saved before the country scope existed get the default scope. */
const norm = (c: Config): Config => ({ ...BASE, ...c, countries: { ...DEFAULT_SCOPE, ...(c.countries ?? {}) } });
const SEED: Version[] = [
  { version: "v1.1", config: BASE, by: "Jordan Lee", at: "2026-12-21T09:00:00Z", note: "Daily overnight scan agreed with FSMPC (less traffic, runs when the office is empty)" },
  { version: "v1.0", config: { ...BASE, scan: { High: "Every 4 hours", Standard: "Daily", Low: "Weekly" } }, by: "Jordan Lee", at: "2026-11-30T12:00:00Z", note: "Initial approved rules" },
  { version: "v0.9", config: { ...BASE, weights: { strategic: 30, technical: 25, commercial: 20, delivery: 15, partner: 5, schedule: 5 } }, by: "Jordan Lee", at: "2026-11-15T09:00:00Z", note: "Pilot weights" },
];
const KEY = "tmp-config-versions";
const FREQ = ["Nightly 02:00", "Twice a day", "Every 4 hours", "Daily", "Weekly"];

export default function ConfigPage() {
  const { role } = useRole();
  const [versions, setVersions] = useState<Version[]>(SEED);
  const [draft, setDraft] = useState<Config>(BASE);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    try { const s = sessionStorage.getItem(KEY); if (s) { const v = (JSON.parse(s) as Version[]).map((x) => ({ ...x, config: norm(x.config) })); setVersions(v); setDraft(v[0].config); } } catch {}
  }, []);

  if (role && !canSee(role.id, "/config")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Configuration" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }

  const live = versions[0];
  const canEdit = role?.id === "owner";
  const total = Object.values(draft.weights).reduce((a, b) => a + b, 0);
  const thrOk = draft.thresholds.priority > draft.thresholds.standard && draft.thresholds.priority <= 100 && draft.thresholds.standard >= 0;
  const changed = JSON.stringify(draft) !== JSON.stringify(live.config);
  const valid = total === 100 && thrOk;

  const persist = (v: Version[]) => { setVersions(v); try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const nextVersion = () => { const [maj, min] = live.version.slice(1).split(".").map(Number); return `v${maj}.${min + 1}`; };

  const approve = () => {
    if (!valid || !changed || !note.trim() || !role) return;
    persist([{ version: nextVersion(), config: draft, by: role.person, at: new Date().toISOString(), note: note.trim() }, ...versions]);
    setNote(""); setMsg(`Approved and published as ${nextVersion()}. New scores use these settings; past scores keep their rule version.`);
  };
  const rollback = (v: Version) => {
    if (!role) return;
    persist([{ version: nextVersion(), config: v.config, by: role.person, at: new Date().toISOString(), note: `Rollback to ${v.version}` }, ...versions]);
    setDraft(v.config); setMsg(`Rolled back to the settings of ${v.version}.`);
  };

  const num = (v: string) => Math.max(0, Math.min(100, Number(v) || 0));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Configuration" subtitle="Business-approved settings. Every change is a new version with approval and rollback; nothing is hard-coded." />

      <div className="card flex flex-wrap items-center justify-between gap-3 text-sm">
        <span>Live rules: <b>{live.version}</b> · approved by {live.by} on {formatDate(live.at)} · “{live.note}”</span>
        {!canEdit && <span className="text-ink-soft">Read-only for your role. The Framework Owner (ETP) approves changes.</span>}
      </div>
      {msg && <div role="status" className="card border border-green-600/40 bg-green-50 text-sm font-semibold text-green-900">{msg}</div>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="w-h">
          <div className="flex items-center justify-between">
            <h2 id="w-h" className="text-base font-semibold">Scoring weights</h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${total === 100 ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>Total {total} / 100</span>
          </div>
          <ul className="mt-3 space-y-2">
            {(Object.keys(LABEL) as (keyof typeof WEIGHTS)[]).map((k) => (
              <li key={k} className="flex items-center gap-3">
                <label htmlFor={`w-${k}`} className="w-48 text-sm">{LABEL[k]}</label>
                <input id={`w-${k}`} type="number" min={0} max={100} disabled={!canEdit} value={draft.weights[k]}
                  onChange={(e) => setDraft({ ...draft, weights: { ...draft.weights, [k]: num(e.target.value) } })}
                  className="w-20 rounded-md border border-line px-2 py-1 text-sm" />
                <div className="h-2 flex-1 rounded-full bg-canvas" aria-hidden="true"><div className="h-2 rounded-full bg-brand" style={{ width: `${draft.weights[k]}%` }} /></div>
              </li>
            ))}
          </ul>
          {total !== 100 && <p role="alert" className="mt-2 text-sm text-red-700">Weights must total exactly 100 before approval.</p>}
        </section>

        <section className="card" aria-labelledby="t-h">
          <h2 id="t-h" className="text-base font-semibold">Routing thresholds</h2>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="t-p" className="text-sm font-semibold">Priority Review from</label>
              <input id="t-p" type="number" disabled={!canEdit} value={draft.thresholds.priority} onChange={(e) => setDraft({ ...draft, thresholds: { ...draft.thresholds, priority: num(e.target.value) } })} className="rounded-md border border-line px-3 py-2 text-sm" />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="t-s" className="text-sm font-semibold">Standard Review from</label>
              <input id="t-s" type="number" disabled={!canEdit} value={draft.thresholds.standard} onChange={(e) => setDraft({ ...draft, thresholds: { ...draft.thresholds, standard: num(e.target.value) } })} className="rounded-md border border-line px-3 py-2 text-sm" />
            </div>
          </div>
          <p className="mt-2 text-sm text-ink-soft">Priority {draft.thresholds.priority}–100 · Standard {draft.thresholds.standard}–{draft.thresholds.priority - 1} · Archive / Monitor below {draft.thresholds.standard}</p>
          {!thrOk && <p role="alert" className="mt-1 text-sm text-red-700">Priority must be higher than Standard.</p>}

          <h2 className="mt-5 text-base font-semibold">Scan frequency by source priority</h2>
          <div className="mt-2 grid grid-cols-3 gap-3">
            {(["High", "Standard", "Low"] as const).map((p) => (
              <div key={p} className="flex flex-col gap-1">
                <label htmlFor={`s-${p}`} className="text-sm font-semibold">{p}</label>
                <select id={`s-${p}`} disabled={!canEdit} value={draft.scan[p]} onChange={(e) => setDraft({ ...draft, scan: { ...draft.scan, [p]: e.target.value } })} className="rounded-md border border-line px-2 py-2 text-sm">
                  {FREQ.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="n-h">
        <h2 id="n-h" className="text-base font-semibold">Notification rules</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4" disabled={!canEdit} checked={draft.notify.analystQueue} onChange={(e) => setDraft({ ...draft, notify: { ...draft.notify, analystQueue: e.target.checked } })} />Notify Bid Managers when a tender needs review</label>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4" disabled={!canEdit} checked={draft.notify.committeeQueue} onChange={(e) => setDraft({ ...draft, notify: { ...draft.notify, committeeQueue: e.target.checked } })} />Notify the Functional Leads when a tender is submitted</label>
          <div className="flex items-center gap-3 text-sm">
            <label htmlFor="n-f">Escalate a connector to IT after</label>
            <input id="n-f" type="number" min={1} max={10} disabled={!canEdit} value={draft.notify.failuresBeforeEscalation} onChange={(e) => setDraft({ ...draft, notify: { ...draft.notify, failuresBeforeEscalation: Math.max(1, Number(e.target.value) || 1) } })} className="w-16 rounded-md border border-line px-2 py-1" /> failures
          </div>
          <div className="flex items-center gap-3 text-sm">
            <label htmlFor="n-d">Remind owners</label>
            <input id="n-d" type="number" min={1} max={30} disabled={!canEdit} value={draft.notify.deadlineReminderDays} onChange={(e) => setDraft({ ...draft, notify: { ...draft.notify, deadlineReminderDays: Math.max(1, Number(e.target.value) || 1) } })} className="w-16 rounded-md border border-line px-2 py-1" /> days before closing
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="c-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="c-h" className="text-base font-semibold">Country scope</h2>
          <span className="text-xs text-ink-soft">FSMPC decision: Micronesian region only, FSM first</span>
        </div>
        <div className="mt-3 grid gap-5 lg:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold">Scanned now</h3>
            <ul className="mt-2 space-y-2 text-sm">
              <li className="flex items-start gap-3">
                <input type="checkbox" checked disabled aria-label="FSM, always scanned" className="mt-0.5 h-4 w-4" />
                <span><b>FSM</b> – {FSM_STATES.join(", ")}<span className="block text-xs text-ink-soft">Always on (MVP)</span></span>
              </li>
              <li className="flex items-start gap-3">
                <input type="checkbox" checked disabled aria-label="Regional notices that cover FSM, always scanned" className="mt-0.5 h-4 w-4" />
                <span>Regional notices that cover FSM<span className="block text-xs text-ink-soft">For example “Micronesia” or “North Pacific”</span></span>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Other Micronesian countries – switch on later</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {LATER.map((c) => (
                <li key={c.key}>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="h-4 w-4" disabled={!canEdit} checked={!!draft.countries[c.key]}
                      onChange={(e) => setDraft({ ...draft, countries: { ...draft.countries, [c.key]: e.target.checked } })} />
                    {c.name}
                    {draft.countries[c.key] !== !!live.config.countries[c.key] && <span className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">Changed</span>}
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Not scanned – awaiting FSMPC’s decision</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {NOT_SCANNED_LABELS.map((t) => <li key={t} className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-800 line-through">{t}</li>)}
            </ul>
            <p className="mt-2 text-xs text-ink-soft">These wider terms are in FSMPC’s keyword table. They stay off unless FSMPC decides to keep them.</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-ink-soft">The scan skips notices outside the scope and lists them in the Discovery feed. A country switched on here is picked up at the next nightly scan.</p>
      </section>

      {canEdit && (
        <section className="card flex flex-col gap-3" aria-labelledby="ap-h">
          <h2 id="ap-h" className="text-base font-semibold">Approve and publish</h2>
          <label htmlFor="ap-note" className="text-sm font-semibold">Reason for change (required)</label>
          <input id="ap-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Increase partner weight for Pacific bids" className="rounded-md border border-line px-3 py-2 text-sm" />
          <div className="flex flex-wrap gap-2">
            <button onClick={approve} disabled={!valid || !changed || !note.trim()} className="btn-primary disabled:opacity-50">Approve as {nextVersion()}</button>
            <button onClick={() => setDraft(live.config)} disabled={!changed} className="btn-secondary disabled:opacity-50">Discard changes</button>
            <span className="self-center text-xs text-ink-soft">{!changed ? "No changes yet." : !valid ? "Fix the errors above first." : "Ready to approve."}</span>
          </div>
        </section>
      )}

      <section className="card p-0" aria-labelledby="vh-h">
        <h2 id="vh-h" className="border-b border-line px-5 py-3 text-base font-semibold">Version history</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr><th scope="col" className="px-5 py-2" style={{ width: "9%" }}>Version</th><th scope="col" className="px-5 py-2" style={{ width: "30%" }}>Weights</th><th scope="col" className="px-5 py-2" style={{ width: "11%" }}>Thresholds</th><th scope="col" className="px-5 py-2" style={{ width: "12%" }}>Countries</th><th scope="col" className="px-5 py-2" style={{ width: "24%" }}>Approved by / reason</th><th scope="col" className="px-5 py-2" style={{ width: "14%" }}><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {versions.map((v, i) => (
                <tr key={v.version + v.at} className="align-top">
                  <th scope="row" className="px-5 py-3 text-left font-semibold">{v.version}{i === 0 && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-900">Live</span>}</th>
                  <td className="px-5 py-3 text-xs">{(Object.keys(LABEL) as (keyof typeof WEIGHTS)[]).map((k) => `${LABEL[k].split(" ")[0]} ${v.config.weights[k]}`).join(" · ")}</td>
                  <td className="px-5 py-3 text-xs">{v.config.thresholds.priority} / {v.config.thresholds.standard}</td>
                  <td className="px-5 py-3 text-xs">{scopeLabel(v.config.countries ?? DEFAULT_SCOPE)}</td>
                  <td className="px-5 py-3 text-xs">{v.by} · {formatDate(v.at)}<div className="text-ink-soft">{v.note}</div></td>
                  <td className="px-5 py-3 text-right">{canEdit && i > 0 && <button onClick={() => rollback(v)} className="text-sm text-brand underline">Roll back to this</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ExchangeRates canEdit={canEdit} person={role?.person ?? ""} />
    </div>
  );
}

/* ---------- Exchange-rate table: FSMPC-approved rates for USD reporting, versioned separately from the rules ---------- */
function ExchangeRates({ canEdit, person }: { canEdit: boolean; person: string }) {
  const [versions, setVersions] = useState<FxVersion[]>(FX_SEED);
  const [draft, setDraft] = useState<FxRate[]>(FX_SEED[0].rates);
  const [txt, setTxt] = useState<Record<string, string>>({});
  const [add, setAdd] = useState({ code: "", name: "", rate: "" });
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => { const v = getFxVersions(); setVersions(v); setDraft(v[0].rates); }, []);

  const live = versions[0];
  const next = `v${(parseInt(live.version.slice(1), 10) || versions.length) + 1}`;
  const rows = canEdit ? draft : live.rates;
  const changed = JSON.stringify(draft) !== JSON.stringify(live.rates);
  const badRate = draft.some((r) => !(r.perUsd > 0));
  const valued = OPPORTUNITIES.filter((o) => o.estimatedValue != null);
  const idsIn = (c: string) => valued.filter((o) => normCur(o.currency) === c).map((o) => o.id);
  const missing = Array.from(new Set(valued.map((o) => normCur(o.currency)))).filter((c) => !live.rates.some((r) => r.code === c));
  const liveRate = (c: string) => live.rates.find((r) => r.code === c)?.perUsd;

  const code = add.code.trim().toUpperCase();
  const addRate = Number(add.rate);
  const addErr = code && !/^[A-Z]{3}$/.test(code) ? "Use the 3-letter currency code, e.g. FJD."
    : code && draft.some((r) => r.code === code) ? `${code} is already in the table.`
    : add.rate.trim() && !(addRate > 0) ? "The rate must be a number above 0." : "";
  const addOk = /^[A-Z]{3}$/.test(code) && !draft.some((r) => r.code === code) && add.name.trim() !== "" && addRate > 0;

  const setRate = (c: string, v: string) => { setTxt({ ...txt, [c]: v }); setDraft(draft.map((r) => (r.code === c ? { ...r, perUsd: Number(v) } : r))); };
  const addRow = () => { if (!addOk) return; setDraft([...draft, { code, name: add.name.trim(), perUsd: addRate }]); setAdd({ code: "", name: "", rate: "" }); setMsg(""); };
  const persist = (v: FxVersion[]) => { setVersions(v); saveFxVersions(v); };
  const approve = () => {
    if (!changed || badRate || !note.trim()) return;
    persist([{ version: next, by: person, at: new Date().toISOString(), note: note.trim(), rates: draft }, ...versions]);
    setNote(""); setTxt({}); setMsg(`Exchange rates ${next} approved. USD equivalents and totals across the system now use these rates.`);
  };
  const rollback = (v: FxVersion) => {
    persist([{ version: next, by: person, at: new Date().toISOString(), note: `Rollback to rates ${v.version}`, rates: v.rates }, ...versions]);
    setDraft(v.rates); setTxt({}); setMsg(`Rolled back to the rates of ${v.version}, published as ${next}.`);
  };

  return (
    <section id="fx" className="card scroll-mt-4 p-0" aria-labelledby="fx-h">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <h2 id="fx-h" className="text-base font-semibold">Exchange-rate table (USD reporting)</h2>
        <span className="text-xs text-ink-soft">Live: <b className="text-ink">rates {live.version}</b> · approved by {live.by} on {formatDate(live.at)}</span>
      </div>
      <div className="flex flex-col gap-3 px-5 py-4">
        <p className="text-sm text-ink-soft">Tender values stay in the tender’s own currency, exactly as written (fields 15 and 16). Reports and the Dashboard show a USD equivalent using this FSMPC-approved table, kept separate from the AI extraction. Rates are units of each currency per 1 USD.</p>
        {msg && <div role="status" className="rounded-md border border-green-600/40 bg-green-50 px-3 py-2 text-sm font-semibold text-green-900">{msg}</div>}
        {missing.length > 0 && (
          <div role="alert" className="flex flex-col gap-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {missing.map((c) => {
              const ids = idsIn(c);
              return (
                <div key={c} className="flex flex-wrap items-center gap-x-3">
                  <span><b>No rate for {c}.</b> {ids.join(", ")} {ids.length > 1 ? "are" : "is"} in {c}, so {ids.length > 1 ? "they have" : "it has"} no USD equivalent and {ids.length > 1 ? "are" : "is"} left out of USD totals.</span>
                  {canEdit && (draft.some((r) => r.code === c)
                    ? <span className="font-semibold">{c} is in your draft: approve the change to apply it.</span>
                    : <button onClick={() => { setAdd({ code: c, name: CURRENCY_NAMES[c] ?? "", rate: "" }); setMsg(""); }} className="text-sm text-brand underline">Add {c}</button>)}
                </div>
              );
            })}
          </div>
        )}
        <div className="overflow-x-auto">
          <table data-nosort className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2" style={{ width: "12%" }}>Code</th>
                <th scope="col" className="px-3 py-2" style={{ width: "30%" }}>Currency</th>
                <th scope="col" className="px-3 py-2" style={{ width: "24%" }}>Units per 1 USD</th>
                <th scope="col" className="px-3 py-2" style={{ width: "16%" }}>USD per 1 unit</th>
                <th scope="col" className="px-3 py-2" style={{ width: "18%" }}>Tenders with a value in it</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => {
                const was = liveRate(r.code);
                const ids = idsIn(r.code);
                return (
                  <tr key={r.code} className="align-middle">
                    <th scope="row" className="px-3 py-2 text-left font-semibold">
                      {r.code}
                      {was === undefined && <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">New</span>}
                    </th>
                    <td className="px-3 py-2">{r.name}</td>
                    <td className="px-3 py-2">
                      {r.code === "USD" ? "1 (base)"
                        : canEdit ? (
                          <span className="flex items-center gap-2">
                            <input aria-label={`Units of ${r.code} per 1 USD`} inputMode="decimal" value={txt[r.code] ?? String(r.perUsd)} onChange={(e) => setRate(r.code, e.target.value)}
                              className={`w-28 rounded-md border px-2 py-1 text-sm ${r.perUsd > 0 ? "border-line" : "border-red-600"}`} />
                            {was !== undefined && was !== r.perUsd && <span className="text-xs text-ink-soft">was {fmtRate(was)}</span>}
                          </span>
                        ) : fmtRate(r.perUsd)}
                    </td>
                    <td className="px-3 py-2">{r.code === "USD" ? "1" : r.perUsd > 0 ? fmtRate(1 / r.perUsd) : "—"}</td>
                    <td className="px-3 py-2">{ids.length ? <span title={ids.join(", ")}>{ids.length}</span> : <span className="text-ink-soft">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {canEdit && badRate && <p role="alert" className="text-sm text-red-700">Each rate must be a number above 0.</p>}

        {canEdit ? (
          <>
            <div className="rounded-md border border-line p-3">
              <div className="text-sm font-semibold">Add a currency</div>
              <div className="mt-2 flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="fx-code" className="text-xs font-semibold">Code</label>
                  <input id="fx-code" value={add.code} maxLength={3} onChange={(e) => { const c = e.target.value.toUpperCase(); setAdd({ ...add, code: c, name: add.name || CURRENCY_NAMES[c] || "" }); }} placeholder="FJD" className="w-24 rounded-md border border-line px-2 py-1.5 text-sm uppercase" />
                </div>
                <div className="flex min-w-[200px] flex-1 flex-col gap-1">
                  <label htmlFor="fx-name" className="text-xs font-semibold">Currency name</label>
                  <input id="fx-name" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="Fiji dollar" className="rounded-md border border-line px-2 py-1.5 text-sm" />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="fx-rate" className="text-xs font-semibold">Units per 1 USD</label>
                  <input id="fx-rate" inputMode="decimal" value={add.rate} onChange={(e) => setAdd({ ...add, rate: e.target.value })} placeholder="e.g. 2.25" className="w-32 rounded-md border border-line px-2 py-1.5 text-sm" />
                </div>
                <button onClick={addRow} disabled={!addOk} className="btn-secondary disabled:opacity-50">Add to the table</button>
              </div>
              {addErr && <p role="alert" className="mt-2 text-sm text-red-700">{addErr}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="fx-note" className="text-sm font-semibold">Reason for change (required)</label>
              <input id="fx-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. January rates from the FSMPC exchange reference" className="rounded-md border border-line px-3 py-2 text-sm" />
              <div className="flex flex-wrap gap-2">
                <button onClick={approve} disabled={!changed || badRate || !note.trim()} className="btn-primary disabled:opacity-50">Approve as rates {next}</button>
                <button onClick={() => { setDraft(live.rates); setTxt({}); }} disabled={!changed} className="btn-secondary disabled:opacity-50">Discard changes</button>
                <span className="self-center text-xs text-ink-soft">{!changed ? "No changes yet." : badRate ? "Fix the rates first." : !note.trim() ? "Add a reason to approve." : "Ready to approve."}</span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-ink-soft">Read-only for your role. The Framework Owner (ETP) approves new rates.</p>
        )}
      </div>

      <h3 className="border-t border-line px-5 py-3 text-sm font-semibold">Rate history</h3>
      <div className="overflow-x-auto">
        <table data-nosort className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-ink-soft">
            <tr>
              <th scope="col" className="px-5 py-2" style={{ width: "12%" }}>Version</th>
              <th scope="col" className="px-5 py-2" style={{ width: "40%" }}>Rates (units per 1 USD)</th>
              <th scope="col" className="px-5 py-2" style={{ width: "32%" }}>Approved by / reason</th>
              <th scope="col" className="px-5 py-2" style={{ width: "16%" }}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {versions.map((v, i) => (
              <tr key={v.version + v.at} className="align-top">
                <th scope="row" className="px-5 py-3 text-left font-semibold">{v.version}{i === 0 && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-900">Live</span>}</th>
                <td className="px-5 py-3 text-xs">{v.rates.filter((r) => r.code !== "USD").map((r) => `${r.code} ${fmtRate(r.perUsd)}`).join(" · ")}</td>
                <td className="px-5 py-3 text-xs">{v.by} · {formatDate(v.at)}<div className="text-ink-soft">{v.note}</div></td>
                <td className="px-5 py-3 text-right">{canEdit && i > 0 && <button onClick={() => rollback(v)} className="text-sm text-brand underline">Roll back to this</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
