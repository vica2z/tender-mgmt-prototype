"use client";

import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { LIBRARY } from "@/lib/data";

const DETAIL: Record<string, { owner: string; signIn: string; note: string; linkedLibrary: string }> = {
  "Power BI": { owner: "Business Owner", signIn: "Microsoft sign-in (Entra ID)", note: "Tender and project dashboards. Report permissions are set in Power BI.", linkedLibrary: "Governance & Admin" },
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

      {opened && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="sys-h">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpened(null)} />
          <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 id="sys-h" className="text-lg font-semibold">{opened} sign-in</h2>
            <p className="mt-2 text-sm">You are leaving the tender portal. {opened} asks for its own sign-in ({DETAIL[opened].signIn}) and checks your permissions there.</p>
            <p className="mt-2 text-xs text-ink-soft">Prototype: the real link opens in a new tab in the live system.</p>
            <div className="mt-4 flex justify-end"><button onClick={() => setOpened(null)} className="btn-primary">OK</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
