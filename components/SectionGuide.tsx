"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SECTIONS, sectionFor } from "@/lib/help";
import { reqsForScreens } from "@/lib/requirements";
import { ReqTag } from "./ReqTags";
import { Icon } from "./Icon";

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
    <div className="no-print mb-3 rounded border border-[#B4D6FA] bg-brand-light" role="region" aria-label="Section guide">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-2 py-1 text-left text-sm">
          <Icon name="infoFilled" className="h-4 w-4 shrink-0 text-brand" />
          <span><span className="font-semibold">How to use this section:</span> {name}</span>
          <span aria-hidden="true" className="text-xs text-brand">{open ? "▲ Hide" : "▼ Show"}</span>
        </button>
        <button
          onClick={() => { try { localStorage.setItem(KEY(name), "1"); } catch {} setHidden(true); }}
          className="flex items-center gap-1 rounded px-2 py-1 text-xs text-ink hover:bg-white/70"
          aria-label="Don’t show again"
        >
          Don’t show again <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
      {open && (
        <div className="px-9 pb-3">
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
