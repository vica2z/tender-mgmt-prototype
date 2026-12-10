"use client";

import { usePathname } from "next/navigation";
import { InfoButton } from "./HelpPanel";
import { ReqStrip } from "./ReqTags";
import { helpFor } from "@/lib/help";
import { reqsForScreen } from "@/lib/requirements";

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const path = usePathname();
  const href = helpFor(path)?.href ?? path;
  const reqs = reqsForScreen(href);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
        </div>
        <InfoButton />
      </div>
      <ReqStrip reqs={reqs} />
    </div>
  );
}
