"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { SCREENS } from "@/lib/help";
import { AREAS, REQUIREMENTS, statusLabel, statusOf, type Area, type Status } from "@/lib/requirements";

const STATUSES: Status[] = ["Built", "Planned", "Not in prototype"];
const BADGE: Record<Status, string> = {
  Built: "bg-green-100 text-green-900",
  Planned: "bg-amber-100 text-amber-900",
  "Not in prototype": "bg-gray-200 text-gray-800",
};

const screenName = (h: string) => (h === "/" ? "Sign in" : SCREENS[h]?.title ?? h);

export default function CoveragePage() {
  const [area, setArea] = useState<"" | Area>("");
  const [status, setStatus] = useState<"" | Status>("");

  const rows = useMemo(
    () => REQUIREMENTS.filter((r) => (!area || r.area === area) && (!status || statusOf(r) === status)),
    [area, status],
  );

  const count = (s: Status) => REQUIREMENTS.filter((r) => statusOf(r) === s).length;

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const head = ["Requirement ID", "Area", "Requirement", "Detail", "Source document & section", "Screen(s)", "Build step", "Status", "Note"];
    const lines = rows.map((r) =>
      [r.id, AREAS[r.area], r.name, r.text, r.source, r.screens.map(screenName).join("; "), String(r.step), statusLabel(r), r.notInPrototype ?? ""].map(esc).join(","),
    );
    const blob = new Blob(["﻿" + [head.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "requirement-coverage.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Requirement coverage" subtitle="Every client requirement, the screen that covers it and its build status." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Total requirements", value: REQUIREMENTS.length, cls: "text-ink" },
          { label: "Built", value: count("Built"), cls: "text-green-800" },
          { label: "Planned", value: count("Planned"), cls: "text-amber-800" },
          { label: "Not in prototype", value: count("Not in prototype"), cls: "text-gray-700" },
        ].map((t) => (
          <div key={t.label} className="card">
            <div className="text-sm text-ink-soft">{t.label}</div>
            <div className={`mt-1 text-3xl font-semibold ${t.cls}`}>{t.value}</div>
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="f-area" className="text-sm font-semibold">Area</label>
          <select id="f-area" value={area} onChange={(e) => setArea(e.target.value as Area | "")} className="rounded-md border border-line px-3 py-2">
            <option value="">All areas</option>
            {(Object.keys(AREAS) as Area[]).map((a) => <option key={a} value={a}>{a} – {AREAS[a]}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="f-status" className="text-sm font-semibold">Status</label>
          <select id="f-status" value={status} onChange={(e) => setStatus(e.target.value as Status | "")} className="rounded-md border border-line px-3 py-2">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="text-sm text-ink-soft">Showing {rows.length} of {REQUIREMENTS.length}</div>
        <button onClick={exportCsv} className="btn-primary ml-auto">Export to CSV</button>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-canvas text-xs uppercase tracking-wide text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3" style={{ width: "8%" }}>ID</th>
              <th scope="col" className="px-4 py-3" style={{ width: "34%" }}>Requirement</th>
              <th scope="col" className="px-4 py-3" style={{ width: "22%" }}>Source document &amp; section</th>
              <th scope="col" className="px-4 py-3" style={{ width: "16%" }}>Screen(s)</th>
              <th scope="col" className="px-4 py-3" style={{ width: "6%" }}>Step</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const st = statusOf(r);
              return (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-brand">{r.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{r.name}</div>
                    <div className="mt-0.5 text-ink-soft">{r.text}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{r.source}</td>
                  <td className="px-4 py-3">
                    {r.screens.length ? (
                      <ul className="space-y-1">
                        {r.screens.map((h) => (
                          <li key={h}><Link href={h} className="text-brand underline">{screenName(h)}</Link></li>
                        ))}
                      </ul>
                    ) : <span className="text-ink-faint">—</span>}
                  </td>
                  <td className="px-4 py-3">{r.step}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE[st]}`}>{statusLabel(r)}</span>
                    {r.notInPrototype && <div className="mt-1 text-xs text-ink-soft">{r.notInPrototype}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
