"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/roles";
import { useRole } from "./RoleProvider";
import { Icon } from "./Icon";
import { SectionGuide } from "./SectionGuide";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { role, setRole, ready } = useRole();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !role) router.replace("/");
  }, [ready, role, router]);

  useEffect(() => setOpen(false), [path]);

  if (!ready || !role) return null;

  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role.id)) })).filter((g) => g.items.length);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 flex h-12 items-center gap-3 bg-brand px-3 text-white">
        <button className="rounded p-1.5 hover:bg-white/10 lg:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}>
          <Icon name="menu" />
        </button>
        <span className="font-semibold">Tender Management</span>
        <span className="hidden text-sm text-white/80 sm:inline">· Prototype</span>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right leading-tight sm:block">
            <div className="text-sm font-semibold">{role.person}</div>
            <div className="text-xs text-white/80">{role.name}</div>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-semibold">
            {role.person.split(" ").map((p) => p[0]).join("")}
          </div>
          <button
            className="flex items-center gap-1 rounded px-2 py-1.5 text-sm hover:bg-white/10"
            onClick={() => { setRole(null); router.push("/"); }}
          >
            <Icon name="signout" className="h-5 w-5" /> <span className="hidden sm:inline">Switch role</span>
          </button>
        </div>
      </header>

      <div className="flex">
        <nav
          className={`fixed inset-y-12 left-0 z-20 w-64 overflow-y-auto border-r border-line bg-white p-3 transition-transform lg:sticky lg:top-12 lg:h-[calc(100vh-3rem)] lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
          aria-label="Main"
        >
          {groups.map((g) => (
            <div key={g.title || "top"} className="mb-4">
              {g.title && <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-ink-faint">{g.title}</div>}
              {g.items.map((i) => {
                const active = path.startsWith(i.href);
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${active ? "bg-brand-light font-semibold text-brand" : "text-ink hover:bg-canvas"}`}
                  >
                    <Icon name={i.icon} className="h-5 w-5" />
                    {i.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        {open && <div className="fixed inset-0 top-12 z-10 bg-black/20 lg:hidden" onClick={() => setOpen(false)} />}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <SectionGuide />
          {children}
        </main>
      </div>

      <footer className="border-t border-line bg-white px-6 py-3 text-xs text-ink-soft">
        Prototype – sample data only. Final system built on Microsoft Power Platform and Azure.
      </footer>
    </div>
  );
}
