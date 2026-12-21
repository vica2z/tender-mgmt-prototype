"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { THRESHOLDS, WEIGHTS, formatDate } from "@/lib/data";

type Config = {
  weights: Record<keyof typeof WEIGHTS, number>;
  thresholds: { priority: number; standard: number };
  scan: { High: string; Standard: string; Low: string };
  notify: { analystQueue: boolean; committeeQueue: boolean; failuresBeforeEscalation: number; deadlineReminderDays: number };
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
};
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
    try { const s = sessionStorage.getItem(KEY); if (s) { const v = JSON.parse(s) as Version[]; setVersions(v); setDraft(v[0].config); } } catch {}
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
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr><th scope="col" className="px-5 py-2" style={{ width: "10%" }}>Version</th><th scope="col" className="px-5 py-2" style={{ width: "34%" }}>Weights</th><th scope="col" className="px-5 py-2" style={{ width: "14%" }}>Thresholds</th><th scope="col" className="px-5 py-2" style={{ width: "26%" }}>Approved by / reason</th><th scope="col" className="px-5 py-2" style={{ width: "16%" }}><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {versions.map((v, i) => (
                <tr key={v.version + v.at} className="align-top">
                  <th scope="row" className="px-5 py-3 text-left font-semibold">{v.version}{i === 0 && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-900">Live</span>}</th>
                  <td className="px-5 py-3 text-xs">{(Object.keys(LABEL) as (keyof typeof WEIGHTS)[]).map((k) => `${LABEL[k].split(" ")[0]} ${v.config.weights[k]}`).join(" · ")}</td>
                  <td className="px-5 py-3 text-xs">{v.config.thresholds.priority} / {v.config.thresholds.standard}</td>
                  <td className="px-5 py-3 text-xs">{v.by} · {formatDate(v.at)}<div className="text-ink-soft">{v.note}</div></td>
                  <td className="px-5 py-3 text-right">{canEdit && i > 0 && <button onClick={() => rollback(v)} className="text-sm text-brand underline">Roll back to this</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
