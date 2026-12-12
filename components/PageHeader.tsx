"use client";

import { usePathname, useRouter } from "next/navigation";
import { InfoButton } from "./HelpPanel";
import { ReqStrip } from "./ReqTags";
import { Icon } from "./Icon";
import { helpFor } from "@/lib/help";
import { NAV } from "@/lib/roles";
import { reqsForScreen } from "@/lib/requirements";

function crumbs(path: string) {
  for (const g of NAV) {
    for (const i of g.items) {
      if (path === i.href || path.startsWith(i.href + "/")) return { group: g.title, item: i };
    }
  }
  return null;
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const path = usePathname();
  const router = useRouter();
  const href = helpFor(path)?.href ?? path;
  const reqs = reqsForScreen(href);
  const c = crumbs(path);
  const sub = c && path !== c.item.href;

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); } catch {}
  };

  return (
    <div className="mb-1 flex flex-col gap-3">
      {/* Command bar */}
      <div className="cmdbar no-print">
        {sub && (
          <button className="cmd" onClick={() => router.back()} aria-label="Back">
            <span aria-hidden="true" className="text-brand">←</span> Back
          </button>
        )}
        <button className="cmd" onClick={() => router.refresh()}><Icon name="refresh" className="h-4 w-4" /> Refresh</button>
        <button className="cmd" onClick={share} title="Copy link to this page"><Icon name="share" className="h-4 w-4" /> Share link</button>
        <button className="cmd" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" /> Print</button>
        <div className="ml-auto pr-1"><InfoButton /></div>
      </div>

      <div className="px-1">
        {c && (
          <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1 text-xs text-ink-soft">
            {c.group && <><span>{c.group}</span><Icon name="chevron" className="h-3 w-3" /></>}
            {sub ? (
              <>
                <a href={c.item.href} className="hover:text-brand hover:underline">{c.item.label}</a>
                <Icon name="chevron" className="h-3 w-3" />
                <span className="text-ink">{title}</span>
              </>
            ) : <span className="text-ink">{c.item.label}</span>}
          </nav>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
        <div className="mt-2"><ReqStrip reqs={reqs} /></div>
      </div>
    </div>
  );
}
