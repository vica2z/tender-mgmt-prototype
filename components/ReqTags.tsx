"use client";

import { useEffect, useRef, useState } from "react";
import { statusLabel, type Requirement } from "@/lib/requirements";

export function ReqTag({ r }: { r: Requirement }) {
  const [open, setOpenState] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) setAlignRight(rect.left + 330 > window.innerWidth);
    setOpenState(v);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <span ref={ref} className="relative inline-block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="rounded border border-brand/40 bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-brand hover:bg-brand-light focus:outline-none focus:ring-2 focus:ring-brand"
      >
        {r.id}
      </button>
      {open && (
        <span role="tooltip" className={`absolute ${alignRight ? "right-0" : "left-0"} top-full z-40 mt-1 block w-80 rounded-md border border-line bg-white p-3 text-left text-xs shadow-lg`}>
          <span className="block font-semibold text-ink">{r.id} · {r.name}</span>
          <span className="mt-1 block text-ink">{r.text}</span>
          <span className="mt-2 block text-ink-soft">Source: {r.source}</span>
          <span className="mt-1 block text-ink-soft">Status: {statusLabel(r)}</span>
        </span>
      )}
    </span>
  );
}

export function ReqStrip({ reqs }: { reqs: Requirement[] }) {
  if (!reqs.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold text-ink-soft">Covers requirements:</span>
      {reqs.map((r) => <ReqTag key={r.id} r={r} />)}
    </div>
  );
}
