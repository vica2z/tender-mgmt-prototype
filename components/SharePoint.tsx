"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DocumentPdf24Regular, DocumentText24Regular, DocumentTable24Regular, Document24Regular,
  SlideText24Regular, ClipboardTaskListLtr24Regular, Building24Regular, BookOpen24Regular,
} from "@fluentui/react-icons";

// SharePoint communication-site header for the Readiness Library.
const SITE_NAV = [
  { label: "Home", href: "/library" },
  { label: "Documents", href: "/library/browse" },
  { label: "Access requests", href: "/access" },
  { label: "Related systems", href: "/systems" },
];

export function SpSiteHeader() {
  const path = usePathname();
  return (
    <div className="overflow-hidden rounded-lg bg-white shadow-card">
      <div className="flex items-center gap-4 px-5 pb-2 pt-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#038387] text-lg font-semibold text-white" aria-hidden="true">RL</div>
        <div className="min-w-0">
          <div className="truncate text-xl font-semibold">Readiness Library</div>
          <div className="text-xs text-ink-soft">Communication site · Approved company documents</div>
        </div>
      </div>
      <nav aria-label="Site navigation" className="flex gap-1 overflow-x-auto px-3">
        {SITE_NAV.map((n) => {
          const on = path === n.href;
          return (
            <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
              className={`relative shrink-0 px-3 py-2.5 text-sm hover:bg-canvas ${on ? "font-semibold" : "text-ink"}`}>
              {n.label}
              {on && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-[#038387]" aria-hidden="true" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

const TYPE_ICON: [RegExp, React.ComponentType<{ className?: string }>, string][] = [
  [/template|form|checklist/i, ClipboardTaskListLtr24Regular, "text-[#185ABD]"],
  [/register|bom|schedule|sheet/i, DocumentTable24Regular, "text-[#107C41]"],
  [/presentation|deck|slide/i, SlideText24Regular, "text-[#C43E1C]"],
  [/policy|framework|guide|procedure|standard|manual/i, DocumentText24Regular, "text-[#185ABD]"],
  [/profile|statement|certificate|report|case/i, DocumentPdf24Regular, "text-[#D13438]"],
];

export function FileIcon({ type }: { type: string }) {
  const m = TYPE_ICON.find(([r]) => r.test(type));
  const C = m?.[1] ?? Document24Regular;
  return <C className={`h-5 w-5 shrink-0 ${m?.[2] ?? "text-ink-soft"}`} aria-hidden="true" />;
}

const CAT_ICON = [Building24Regular, ClipboardTaskListLtr24Regular, BookOpen24Regular, DocumentTable24Regular, DocumentText24Regular];
export function CatIcon({ i }: { i: number }) {
  const C = CAT_ICON[i % CAT_ICON.length];
  return <C className="h-6 w-6 text-[#038387]" aria-hidden="true" />;
}
