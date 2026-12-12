"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { SpSiteHeader, FileIcon, CatIcon } from "@/components/SharePoint";
import { Library24Regular } from "@fluentui/react-icons";
import { useRole } from "@/components/RoleProvider";
import { LIBRARY, canSeeDoc } from "@/lib/data";

const CAT_TEXT: Record<string, string> = {
  corporate: "Company profile, capability statements, brand and client feedback.",
  policies: "Policies, frameworks, manuals and the tender compilation guide.",
  technical: "Standards, references, registers and project references.",
  commercial: "Cost, partner and guarantee registers, templates and certificates.",
  hr: "HR policies, procedures and CVs.",
};

export default function LibraryHome() {
  const { role } = useRole();
  const router = useRouter();
  const [q, setQ] = useState("");
  if (!role) return null;

  const visible = LIBRARY.documents.filter((d) => canSeeDoc(role.id, d));
  const hiddenCount = LIBRARY.documents.length - visible.length;
  const recent = visible.filter((d) => d.status === "Approved").slice().sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate)).slice(0, 5);
  const frequent = visible.filter((d) => ["Template", "Guide", "Capability evidence"].includes(d.type)).slice(0, 5);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Readiness Library" subtitle="One front page for approved company documents. Documents stay in their own source libraries; this page only links to them." />

      <SpSiteHeader />

      <form className="card" role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/library/browse?q=${encodeURIComponent(q.trim())}`); }}>
        <label htmlFor="lib-q" className="text-base font-semibold">Search the library</label>
        <div className="mt-2 flex gap-2">
          <input id="lib-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. template, policy, capability" className="flex-1 rounded-md border border-line px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand" />
          <button type="submit" className="btn-primary">Search</button>
        </div>
        <p className="mt-2 text-xs text-ink-soft">Results only include documents your role may open{hiddenCount ? `. ${hiddenCount} restricted document(s) are not shown to you.` : "."}</p>
      </form>

      <section aria-labelledby="cat-h">
        <h2 id="cat-h" className="mb-2 text-lg font-semibold">Quick links</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {LIBRARY.categories.map((c, i) => (
            <li key={c.id}>
              <Link href={`/library/browse?cat=${c.id}`} className="card flex h-full flex-col gap-1 transition hover:shadow-s8 hover:ring-1 hover:ring-[#038387]">
                <CatIcon i={i} />
                <span className="mt-1 font-semibold">{c.name}</span>
                <span className="text-xs text-ink-soft">{CAT_TEXT[c.id]}</span>
                <span className="mt-auto pt-2 text-sm text-brand">{visible.filter((d) => d.category === c.id).length} documents →</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-ink-soft">Categories are navigation views, not extra copies. Each document lives once, in its owning library.</p>
      </section>

      <section aria-labelledby="src-h">
        <h2 id="src-h" className="mb-2 text-lg font-semibold">Document libraries</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIBRARY.libraries.map((l) => {
            const n = visible.filter((d) => d.library === l.id).length;
            return (
              <li key={l.id}>
                <Link href={`/library/browse?lib=${l.id}`} className="card flex h-full items-start justify-between gap-3 transition hover:shadow-s8 hover:ring-1 hover:ring-[#038387]">
                  <span className="flex gap-3"><Library24Regular className="h-6 w-6 shrink-0 text-[#038387]" aria-hidden="true" /><span>
                    <span className="block font-semibold">{l.name}</span>
                    <span className="block text-xs text-ink-soft">Owner: {l.owner}</span>
                    <span className="block text-xs text-ink-soft">Custodian: {l.custodian}</span>
                  </span></span>
                  <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">{n} visible</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card" aria-labelledby="rec-h">
          <h2 id="rec-h" className="text-base font-semibold">Recently updated</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {recent.map((d) => (
              <li key={d.id} className="flex gap-2 py-2">
                <FileIcon type={d.type} />
                <div><Link href={`/library/browse?q=${encodeURIComponent(d.title)}`} className="font-semibold text-brand hover:underline">{d.title}</Link>
                <div className="text-xs text-ink-soft">{d.businessUnit} · v{d.version}</div></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="freq-h">
          <h2 id="freq-h" className="text-base font-semibold">Frequently used</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {frequent.map((d) => (
              <li key={d.id} className="flex gap-2 py-2">
                <FileIcon type={d.type} />
                <div><Link href={`/library/browse?q=${encodeURIComponent(d.title)}`} className="font-semibold text-brand hover:underline">{d.title}</Link>
                <div className="text-xs text-ink-soft">{d.type} · {d.businessUnit}</div></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="acc-h">
          <h2 id="acc-h" className="text-base font-semibold">Access and help</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>Open a document link.</li>
            <li>If you see “Access denied”, click “Request access”.</li>
            <li>Give your business reason.</li>
            <li>The document owner approves; IT grants access.</li>
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/access" className="btn-secondary px-3 py-1.5">My access requests</Link>
            <Link href="/systems" className="btn-secondary px-3 py-1.5">Related systems</Link>
          </div>
          <p className="mt-3 text-xs text-ink-soft">Questions about a document? Contact its library owner, listed above.</p>
        </section>
      </div>
    </div>
  );
}
