"use client";

import { useRole } from "@/components/RoleProvider";
import { PageHeader } from "@/components/PageHeader";
import { DATA_SUMMARY } from "@/lib/data";

const TILES: { label: string; key: keyof typeof DATA_SUMMARY }[] = [
  { label: "Approved sources", key: "sources" },
  { label: "Sources in MVP", key: "mvpSources" },
  { label: "Sample tenders", key: "opportunities" },
  { label: "Scored tenders", key: "scored" },
  { label: "Library documents", key: "documents" },
  { label: "Source libraries", key: "libraries" },
  { label: "Demo users", key: "users" },
  { label: "Audit entries", key: "audit" },
];

export default function HomePage() {
  const { role } = useRole();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={`Welcome, ${role?.person.split(" ")[0] ?? ""}`} subtitle={role?.name} />
      <div className="card">
        <h2 className="text-base font-semibold">Sample data loaded</h2>
        <p className="mt-1 text-sm text-ink-soft">The prototype runs on sample data only. The full home page (search, quick links, tasks and pipeline) is built in step 3.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TILES.map((t) => (
            <div key={t.key} className="rounded-md border border-line px-4 py-3">
              <div className="text-xs text-ink-soft">{t.label}</div>
              <div className="mt-1 text-2xl font-semibold">{DATA_SUMMARY[t.key]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
