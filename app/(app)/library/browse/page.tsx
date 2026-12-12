"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { SpSiteHeader, FileIcon } from "@/components/SharePoint";
import { Add20Regular, ArrowUpload20Regular, Filter20Regular, TextBulletListLtr20Regular } from "@fluentui/react-icons";
import { useRole } from "@/components/RoleProvider";
import { LIBRARY, canSeeDoc, formatDate, type Classification, type LibraryDoc } from "@/lib/data";

const CLASS_STYLE: Record<Classification, string> = {
  General: "bg-green-100 text-green-900",
  Internal: "bg-brand-light text-brand",
  Confidential: "bg-amber-100 text-amber-900",
  "Highly Restricted": "bg-red-100 text-red-900",
};
const CLASS_RULE: Record<Classification, string> = {
  General: "All staff can read.",
  Internal: "Internal staff groups only.",
  Confidential: "Named groups; access needs owner approval.",
  "Highly Restricted": "Separate library; minimum named members.",
};
const STATUS_STYLE: Record<LibraryDoc["status"], string> = {
  Approved: "bg-green-100 text-green-900",
  "Under Review": "bg-amber-100 text-amber-900",
  Draft: "bg-canvas text-ink",
  Superseded: "bg-gray-200 text-gray-800",
  Archived: "bg-gray-200 text-gray-800",
};

const SHARED_LINK_DOC = "DOC-010"; // Cost estimate register / BOM (Confidential)
const TODAY = new Date("2026-12-11");

function Browse() {
  const params = useSearchParams();
  const { role } = useRole();
  const [showFilters, setShowFilters] = useState(true);
  const [cat, setCat] = useState(params.get("cat") ?? "");
  const [lib, setLib] = useState(params.get("lib") ?? "");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [cls, setCls] = useState("");
  const [reviewDue, setReviewDue] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [denied, setDenied] = useState<LibraryDoc | null>(null);

  useEffect(() => { setCat(params.get("cat") ?? ""); setLib(params.get("lib") ?? ""); setQ(params.get("q") ?? ""); }, [params]);

  const visible = useMemo(() => (role ? LIBRARY.documents.filter((d) => canSeeDoc(role.id, d)) : []), [role]);
  const rows = useMemo(() => visible.filter((d) =>
    (!cat || d.category === cat) && (!lib || d.library === lib) && (!type || d.type === type) && (!status || d.status === status) && (!cls || d.classification === cls) &&
    (!reviewDue || (new Date(d.reviewDate).getTime() - TODAY.getTime()) / 86_400_000 <= 90) &&
    (!q.trim() || [d.title, d.type, d.businessUnit, ...d.keywords].join(" ").toLowerCase().includes(q.trim().toLowerCase())),
  ), [visible, cat, lib, type, status, cls, reviewDue, q]);

  if (!role) return null;
  const sharedDoc = LIBRARY.documents.find((d) => d.id === SHARED_LINK_DOC)!;
  const allowedClasses = LIBRARY.classifications.filter((c) => c.visibleTo.includes(role.id)).map((c) => c.name);
  const types = Array.from(new Set(visible.map((d) => d.type))).sort();

  const openLink = (d: LibraryDoc) => (canSeeDoc(role.id, d) ? (setOpen(d.id), setDenied(null)) : (setDenied(d), setOpen(null)));
  const clear = () => { setCat(""); setLib(""); setQ(""); setType(""); setStatus(""); setCls(""); setReviewDue(false); };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Library browse" subtitle="Approved documents with their metadata. You only see documents your role may open." />
      <SpSiteHeader />

      {/* Shared link demo: the only way a restricted document reaches someone without access */}
      <section className="card border border-brand/30" aria-labelledby="share-h">
        <h2 id="share-h" className="text-sm font-semibold">Link shared with you</h2>
        <p className="mt-1 text-sm text-ink-soft">A colleague sent you a link in an email. Links never grant access: permissions are checked at the source library.</p>
        <button onClick={() => openLink(sharedDoc)} className="mt-2 text-left text-sm font-semibold text-brand underline">
          {canSeeDoc(role.id, sharedDoc) ? sharedDoc.title : "sharepoint/…/Procurement/Registers/DOC-010"}
        </button>
      </section>

      {denied && (
        <section role="alert" className="card border-2 border-red-300 bg-red-50">
          <h2 className="text-lg font-semibold text-red-900">Access denied</h2>
          <p className="mt-1 text-sm">You don’t have permission to open this document. It is classified <b>{denied.classification}</b> and owned by the {denied.owner}.</p>
          <p className="mt-1 text-sm">{CLASS_RULE[denied.classification]}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/access?doc=${denied.id}`} className="btn-primary">Request access</Link>
            <button onClick={() => setDenied(null)} className="btn-secondary">Close</button>
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white px-1 py-1 shadow-card">
          <button className="cmd" disabled title="Read-only in the prototype"><Add20Regular className="h-4 w-4" /> New</button>
          <button className="cmd" disabled title="Read-only in the prototype"><ArrowUpload20Regular className="h-4 w-4" /> Upload</button>
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          <button className="cmd" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}><Filter20Regular className="h-4 w-4" /> {showFilters ? "Hide filters" : "Filters"}</button>
          <span className="ml-auto flex items-center gap-1 px-2 text-sm"><TextBulletListLtr20Regular className="h-4 w-4 text-brand" aria-hidden="true" /> All Documents</span>
        </div>
        <h2 className="px-1 text-xl font-semibold">Documents <span className="text-sm font-normal text-ink-soft">· {rows.length} of {visible.length} you may open</span></h2>
      </div>
      <div className={`card flex flex-wrap items-end gap-4 ${showFilters ? "" : "hidden"}`}>
        <div className="flex min-w-[200px] flex-1 flex-col gap-1">
          <label htmlFor="b-q" className="text-sm font-semibold">Search</label>
          <input id="b-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, type, keyword" className="rounded-md border border-line px-3 py-2" />
        </div>
        <Select id="b-cat" label="Category" value={cat} set={setCat} options={LIBRARY.categories.map((c) => [c.id, c.name])} />
        <Select id="b-lib" label="Source library / business unit" value={lib} set={setLib} options={LIBRARY.libraries.map((l) => [l.id, l.name])} />
        <Select id="b-type" label="Document type" value={type} set={setType} options={types.map((t) => [t, t])} />
        <Select id="b-status" label="Status" value={status} set={setStatus} options={["Approved", "Under Review", "Draft", "Superseded", "Archived"].map((s) => [s, s])} />
        <Select id="b-cls" label="Classification" value={cls} set={setCls} options={allowedClasses.map((c) => [c, c])} />
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={reviewDue} onChange={(e) => setReviewDue(e.target.checked)} className="h-4 w-4" /> Review due in 90 days</label>
        <span className="pb-2 text-sm text-ink-soft">Showing {rows.length} of {visible.length} you may open</span>
        <button onClick={clear} className="pb-2 text-sm text-brand underline">Clear</button>
      </div>

      <div className="card overflow-x-auto p-0">
        <table data-nosort className="w-full min-w-[960px] text-left text-sm">
          <thead className=" text-xs text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3" style={{ width: "32%" }}>Name</th>
              <th scope="col" className="px-4 py-3" style={{ width: "14%" }}>Type</th>
              <th scope="col" className="px-4 py-3" style={{ width: "15%" }}>Business unit</th>
              <th scope="col" className="px-4 py-3" style={{ width: "13%" }}>Classification</th>
              <th scope="col" className="px-4 py-3" style={{ width: "11%" }}>Status</th>
              <th scope="col" className="px-4 py-3" style={{ width: "15%" }}>Review date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const days = (new Date(d.reviewDate).getTime() - TODAY.getTime()) / 86_400_000;
              const isOpen = open === d.id;
              return (
                <Row key={d.id}>
                  <tr className="border-t border-line align-top">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className="flex gap-2.5"><FileIcon type={d.type} /><div>
                      <button onClick={() => setOpen(isOpen ? null : d.id)} aria-expanded={isOpen} className="text-left font-semibold text-ink hover:text-brand hover:underline">{d.title}</button>
                      <div className="text-xs text-ink-soft">{d.id} · v{d.version}</div></div></div>
                    </th>
                    <td className="px-4 py-3">{d.type}</td>
                    <td className="px-4 py-3">{d.businessUnit}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CLASS_STYLE[d.classification]}`}>{d.classification}</span></td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[d.status]}`}>{d.status}</span></td>
                    <td className="px-4 py-3">{formatDate(d.reviewDate)}{days <= 90 && <div className="text-xs font-semibold text-amber-900">Review due</div>}</td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-canvas/60">
                      <td colSpan={6} className="px-4 py-4">
                        <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
                          {[
                            ["Title", d.title], ["Document type", d.type], ["Business unit", d.businessUnit], ["Owner", d.owner],
                            ["Classification", `${d.classification} – ${CLASS_RULE[d.classification]}`], ["Project / programme", d.project ?? "—"],
                            ["Effective date", formatDate(d.effectiveDate)], ["Review date", formatDate(d.reviewDate)], ["Status", d.status],
                            ["Version", d.version], ["Retention", d.retention], ["Related system", d.relatedSystem ?? "—"], ["Keywords", d.keywords.join(", ")],
                          ].map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-36 shrink-0 text-ink-soft">{k}</dt><dd>{v}</dd></div>)}
                        </dl>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <a href="#" onClick={(e) => e.preventDefault()} className="btn-primary px-3 py-1.5">Open in {d.businessUnit} library</a>
                          {d.status === "Superseded" && <span className="self-center text-xs text-amber-900">Superseded: use the current version.</span>}
                        </div>
                      </td>
                    </tr>
                  )}
                </Row>
              );
            })}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-soft">No documents you may open match these filters.</td></tr>}
          </tbody>
        </table>
      </div>

      <section className="card" aria-labelledby="cls-h">
        <h2 id="cls-h" className="text-sm font-semibold">Classification levels</h2>
        <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {LIBRARY.classifications.map((c) => (
            <li key={c.name} className="rounded-md border border-line px-3 py-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CLASS_STYLE[c.name]}`}>{c.name}</span>
              <div className="mt-1 text-xs">{CLASS_RULE[c.name]}</div>
              <div className="mt-1 text-xs text-ink-soft">{c.visibleTo.includes(role.id) ? "You can open these." : "Hidden from your role."}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Select({ id, label, value, set, options }: { id: string; label: string; value: string; set: (v: string) => void; options: string[][] }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <select id={id} value={value} onChange={(e) => set(e.target.value)} className="rounded-md border border-line px-3 py-2">
        <option value="">All</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) { return <>{children}</>; }

export default function LibraryBrowsePage() {
  return (
    <Suspense fallback={<div className="card">Loading…</div>}>
      <Browse />
    </Suspense>
  );
}
