"use client";

import { useState } from "react";
import Link from "next/link";
import { useRole } from "@/components/RoleProvider";
import { OPPORTUNITIES, formatMoney } from "@/lib/data";
import { sumUsd, useFx } from "@/lib/fx";
import type { RoleId } from "@/lib/roles";
import { PageHeader } from "@/components/PageHeader";
import { LIBRARY } from "@/lib/data";

const DETAIL: Record<string, { owner: string; signIn: string; note: string; linkedLibrary: string }> = {
  "Power BI": { owner: "Framework Owner (ETP)", signIn: "Microsoft sign-in (Entra ID)", note: "Tender and project dashboards. Report permissions are set in Power BI.", linkedLibrary: "Governance & Admin" },
  Sensei: { owner: "P3MO", signIn: "Vendor sign-in", note: "Project management. Won tenders are handed over by scheduled file exchange (no API).", linkedLibrary: "P3MO" },
  Petrox: { owner: "Operations", signIn: "Petrox sign-in", note: "Operational system. Link only.", linkedLibrary: "Energy Solutions" },
  CARL: { owner: "AMMO", signIn: "CARL sign-in", note: "Asset and maintenance management. Link only.", linkedLibrary: "AMMO" },
  SCADA: { owner: "Operations technology", signIn: "Separate OT sign-in", note: "View links only. No operational control is exposed from this portal.", linkedLibrary: "Energy Solutions" },
};

export default function SystemsPage() {
  const [opened, setOpened] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Related systems" subtitle="Controlled links to other company systems. Each keeps its own sign-in; a link never grants access." />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LIBRARY.relatedSystems.map((s) => {
          const d = DETAIL[s.name];
          return (
            <li key={s.name} className="card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold">{s.name}</h2>
                {s.name === "SCADA" && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-900">View only</span>}
              </div>
              <p className="text-sm text-ink-soft">{s.purpose}</p>
              <dl className="grid grid-cols-[90px_1fr] gap-x-2 gap-y-1 text-xs">
                <dt className="text-ink-soft">Owner</dt><dd>{d.owner}</dd>
                <dt className="text-ink-soft">Sign-in</dt><dd>{d.signIn}</dd>
                <dt className="text-ink-soft">Library</dt><dd>{d.linkedLibrary}</dd>
              </dl>
              <p className="text-xs">{d.note}</p>
              <button onClick={() => setOpened(s.name)} className="btn-secondary mt-auto">Open {s.name} ↗</button>
            </li>
          );
        })}
      </ul>

      {opened && <SystemFlow name={opened} onClose={() => setOpened(null)} />}
    </div>
  );
}

/* ---------- Demo: what happens after "Open <system>" ---------- */

// Sample permissions held in each external system (demo only).
const ACCESS: Record<string, RoleId[]> = {
  "Power BI": ["owner", "committee", "it", "analyst"],
  Sensei: ["owner", "analyst"],
  Petrox: ["it"],
  CARL: ["it"],
  SCADA: ["it"],
};

const STEPS = ["Leave portal", "Sign in", "Permission check", "Open system"];

function SystemFlow({ name, onClose }: { name: string; onClose: () => void }) {
  const { role } = useRole();
  const [step, setStep] = useState(0);
  const d = DETAIL[name];
  const allowed = role ? ACCESS[name].includes(role.id) : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="sys-h">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-s64">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 id="sys-h" className="text-lg font-semibold">Open {name} <span className="ml-1 rounded bg-[#FFF4CE] px-1.5 py-0.5 text-xs font-semibold text-[#835B00]">Demo</span></h2>
          <button onClick={onClose} className="rounded px-2 py-1 text-xl leading-none hover:bg-canvas" aria-label="Close">×</button>
        </div>

        <ol className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line bg-canvas px-5 py-2 text-xs" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s} className={`flex items-center gap-1.5 ${i === step ? "font-semibold text-ink" : i < step ? "text-[#0E700E]" : "text-ink-soft"}`} aria-current={i === step ? "step" : undefined}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${i === step ? "bg-brand text-white" : i < step ? "bg-[#0E700E] text-white" : "bg-line"}`}>{i < step ? "✓" : i + 1}</span>{s}
            </li>
          ))}
        </ol>

        <div className="overflow-y-auto px-5 py-5 text-sm">
          {step === 0 && (
            <div className="flex flex-col gap-3">
              <p>You are leaving the tender portal. <b>{name}</b> asks for its own sign-in (<b>{d.signIn}</b>) and checks your permissions there.</p>
              <p className="msgbar">A link never grants access. Opening this tile does not change any permissions.</p>
              <p className="text-xs text-ink-soft">Live system: opens {name} in a new browser tab.</p>
            </div>
          )}

          {step === 1 && (
            <div className="mx-auto flex max-w-sm flex-col gap-3 rounded-lg border border-line p-6 shadow-card">
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{name}</div>
              <div className="text-xl font-semibold">Sign in</div>
              <p className="text-xs text-ink-soft">Using {d.signIn}</p>
              <label className="flex flex-col gap-1 text-xs font-semibold">Account
                <input readOnly value={role?.loginId ?? ""} className="px-2 text-sm font-normal" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">Password
                <input readOnly type="password" value="demo-password" className="px-2 text-sm font-normal" />
              </label>
              {name === "Power BI" && <p className="text-xs text-ink-soft">Single sign-on: you are already signed in to Microsoft 365, so this step is automatic in the live system.</p>}
              <p className="text-xs text-ink-soft">Simulated screen. No real password is used.</p>
            </div>
          )}

          {step === 2 && (
            allowed ? (
              <div className="flex flex-col gap-3">
                <p className="rounded border border-[#9FD89F] bg-[#F1FAF1] px-3 py-2 font-semibold text-[#0E700E]">Access granted by {name}.</p>
                <p><b>{role?.person}</b> ({role?.name}) has a {name} account. {name} decides what this person can see, not the tender portal.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="rounded border border-[#F1BBBC] bg-[#FDF3F4] px-3 py-2 font-semibold text-[#B10E1C]">Access denied by {name}.</p>
                <p><b>{role?.person}</b> ({role?.name}) does not have a {name} account. Signing in to the tender portal does not give access to other systems.</p>
                <p>To get access, ask the system owner (<b>{d.owner}</b>) through IT. In this demo, these roles have access: {ACCESS[name].map((r) => ROLE_LABEL[r]).join(", ")}.</p>
                <Link href="/access" className="btn-secondary self-start">Go to access requests</Link>
              </div>
            )
          )}

          {step === 3 && <SystemPreview name={name} />}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">
          {step > 0 && step < 3 && <button onClick={() => setStep(step - 1)} className="btn-secondary">Back</button>}
          {step === 0 && <button onClick={onClose} className="btn-secondary">Cancel</button>}
          {step === 0 && <button onClick={() => setStep(1)} className="btn-primary">Continue to {name}</button>}
          {step === 1 && <button onClick={() => setStep(2)} className="btn-primary">Sign in</button>}
          {step === 2 && allowed && <button onClick={() => setStep(3)} className="btn-primary">Open {name}</button>}
          {(step === 3 || (step === 2 && !allowed)) && <button onClick={onClose} className={step === 3 ? "btn-primary" : "btn-secondary"}>Back to the tender portal</button>}
        </div>
      </div>
    </div>
  );
}

const ROLE_LABEL: Record<RoleId, string> = { owner: "Framework Owner (ETP)", analyst: "Bid Manager", committee: "Functional Leads", it: "ITM / FM-CP&T", staff: "Bid Sponsor" };

function SystemPreview({ name }: { name: string }) {
  const fx = useFx();
  const frame = (title: string, children: React.ReactNode, note: string) => (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-lg border border-line">
        <div className="flex items-center justify-between bg-[#242424] px-3 py-2 text-xs text-white"><span className="font-semibold">{name}</span><span className="text-white/70">{title}</span></div>
        <div className="bg-white p-4">{children}</div>
      </div>
      <p className="text-xs text-ink-soft">{note}</p>
    </div>
  );

  if (name === "Power BI") {
    const active = OPPORTUNITIES.filter((o) => !["No-Go", "Closed"].includes(o.status));
    const value = sumUsd(active, fx).total; // converted to USD with the FSMPC rate table
    const by = ["Discovered", "Screened", "Analyst Review", "Committee Review", "Go", "Pursuit"].map((s) => ({ s, n: OPPORTUNITIES.filter((o) => o.status === s).length }));
    const max = Math.max(1, ...by.map((b) => b.n));
    return frame("Tender pipeline report", (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded border border-line p-2"><div className="text-lg font-semibold">{active.length}</div><div className="text-xs text-ink-soft">Active tenders</div></div>
          <div className="rounded border border-line p-2"><div className="text-lg font-semibold">{formatMoney(value, "USD")}</div><div className="text-xs text-ink-soft">Pipeline value (USD)</div></div>
          <div className="rounded border border-line p-2"><div className="text-lg font-semibold">43%</div><div className="text-xs text-ink-soft">Win rate (sample)</div></div>
        </div>
        <div className="flex flex-col gap-1">
          {by.map((b) => (
            <div key={b.s} className="flex items-center gap-2 text-xs"><span className="w-32 shrink-0">{b.s}</span><span className="h-3 rounded-sm bg-[#F2C811]" style={{ width: `${(b.n / max) * 60}%` }} /><span>{b.n}</span></div>
          ))}
        </div>
      </div>
    ), "Live system: the report reads the governed tender records. Report permissions are set in Power BI.");
  }

  if (name === "Sensei") {
    const won = OPPORTUNITIES.filter((o) => ["Go", "Pursuit"].includes(o.status)).slice(0, 4);
    return frame("Projects", (
      <table data-nosort className="w-full text-left text-xs">
        <thead><tr><th className="py-1">Project</th><th className="py-1">From tender</th><th className="py-1">Status</th></tr></thead>
        <tbody>{won.map((o) => <tr key={o.id}><td className="py-1.5">{o.title}</td><td>{o.id}</td><td>Handover received</td></tr>)}</tbody>
      </table>
    ), "Live system: won tenders arrive by the scheduled CSV file exchange (SENSEI has no API). Project updates go back the same way.");
  }

  if (name === "SCADA") {
    return frame("Operations overview (view only)", (
      <div className="flex flex-col gap-2 text-xs">
        <p className="rounded border border-[#F1BBBC] bg-[#FDF3F4] px-2 py-1 font-semibold text-[#B10E1C]">View only. No controls are available from this link.</p>
        <div className="grid grid-cols-3 gap-2 text-center">
          {["Site A · Normal", "Site B · Normal", "Site C · Maintenance"].map((t) => <div key={t} className="rounded border border-line p-2">{t}</div>)}
        </div>
      </div>
    ), "Live system: separate OT sign-in and network rules apply. The portal never exposes operational control.");
  }

  const rows = name === "CARL"
    ? [["WO-1042", "Transformer inspection", "Open"], ["WO-1043", "Generator service", "Scheduled"], ["WO-1044", "Meter calibration", "Done"]]
    : [["OPS-221", "Daily fuel report", "Submitted"], ["OPS-222", "Depot stock check", "Open"], ["OPS-223", "Shift handover", "Done"]];
  return frame(name === "CARL" ? "Work orders" : "Operations log", (
    <table data-nosort className="w-full text-left text-xs">
      <thead><tr><th className="py-1">Ref</th><th className="py-1">Item</th><th className="py-1">Status</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]}><td className="py-1.5">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
    </table>
  ), `Live system: ${name} opens in its own tab with its own sign-in. Link only, no data is copied into the portal.`);
}
