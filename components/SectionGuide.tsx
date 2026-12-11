"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SECTIONS, sectionFor } from "@/lib/help";
import { reqsForScreens } from "@/lib/requirements";
import { ReqTag } from "./ReqTags";

const KEY = (s: string) => `tmp-hide-guide-${s}`;

export function SectionGuide() {
  const path = usePathname();
  const name = sectionFor(path);
  const [hidden, setHidden] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!name) return;
    try { setHidden(localStorage.getItem(KEY(name)) === "1"); } catch { setHidden(false); }
    setOpen(false);
  }, [name]);

  if (!name || hidden) return null;
  const steps = SECTIONS[name].steps;

  return (
    <div className="no-print mb-5 rounded-lg border border-brand/30 bg-brand-light">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-2 py-1 text-sm font-semibold text-brand">
          <span aria-hidden="true">{open ? "▾" : "▸"}</span> How to use this section: {name}
        </button>
        <button
          onClick={() => { try { localStorage.setItem(KEY(name), "1"); } catch {} setHidden(true); }}
          className="text-xs text-ink-soft underline hover:text-ink"
        >
          Don’t show again
        </button>
      </div>
      {open && (
        <div className="px-4 pb-4">
          <ol className="list-decimal space-y-1.5 pl-6 text-sm">
            {steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
            <span className="font-semibold">This section covers:</span>
            {reqsForScreens(SECTIONS[name].hrefs).map((r) => <ReqTag key={r.id} r={r} />)}
          </div>
        </div>
      )}
    </div>
  );
}
