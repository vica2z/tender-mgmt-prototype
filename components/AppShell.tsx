"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/roles";
import { useRole } from "./RoleProvider";
import { Icon } from "./Icon";
import { SectionGuide } from "./SectionGuide";
import { GridEnhancer } from "./GridEnhancer";

const NAV_KEY = "tmp-nav-collapsed";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { role, setRole, ready } = useRole();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (ready && !role) router.replace("/");
  }, [ready, role, router]);

  useEffect(() => { setOpen(false); setMenu(false); }, [path]);
  useEffect(() => { try { setCollapsed(localStorage.getItem(NAV_KEY) === "1"); } catch {} }, []);

  const toggleCollapse = () => {
    const v = !collapsed;
    setCollapsed(v);
    try { localStorage.setItem(NAV_KEY, v ? "1" : "0"); } catch {}
  };

  if (!ready || !role) {
    return (
      <div className="min-h-screen bg-canvas" aria-busy="true" aria-label="Loading">
        <div className="h-12 bg-suite" />
        <div className="space-y-3 p-8">
          <div className="skeleton h-7 w-64" />
          <div className="skeleton h-4 w-96 max-w-full" />
          <div className="skeleton h-40 w-full" />
        </div>
      </div>
    );
  }

  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role.id)) })).filter((g) => g.items.length);
  const initials = role.person.split(" ").map((p) => p[0]).join("");
  const narrow = collapsed && !open;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Microsoft 365 suite header */}
      <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center bg-suite text-white">
        <button className="flex h-12 w-12 items-center justify-center hover:bg-white/10" aria-label="App launcher" title="App launcher">
          <Icon name="waffle" className="h-5 w-5" />
        </button>
        <button className="flex h-12 w-10 items-center justify-center hover:bg-white/10 lg:hidden" aria-label="Open navigation" onClick={() => setOpen(!open)}>
          <Icon name="menu" className="h-5 w-5" />
        </button>
        <Link href="/home" className="truncate px-2 text-base font-semibold hover:underline">Tender Management</Link>
        <span className="hidden border-l border-white/30 pl-3 text-sm text-white/85 md:inline">Prototype</span>

        <form
          role="search"
          className="mx-4 hidden max-w-md flex-1 md:flex"
          onSubmit={(e) => { e.preventDefault(); router.push("/home"); }}
        >
          <label className="flex h-8 w-full items-center gap-2 rounded bg-white/90 px-2.5 text-ink focus-within:bg-white">
            <Icon name="search20" className="h-4 w-4 text-brand" />
            <span className="sr-only">Search</span>
            <input type="search" placeholder="Search" className="h-7 min-h-0 flex-1 !border-0 bg-transparent p-0 text-sm placeholder:text-ink-soft focus:!border-0" />
          </label>
        </form>

        <div className="ml-auto flex items-center">
          <button className="hidden h-12 w-12 items-center justify-center hover:bg-white/10 sm:flex" aria-label="Notifications" title="Notifications"><Icon name="bell" className="h-5 w-5" /></button>
          <Link href="/config" className="hidden h-12 w-12 items-center justify-center hover:bg-white/10 sm:flex" aria-label="Settings" title="Settings"><Icon name="settings" className="h-5 w-5" /></Link>
          <Link href="/coverage" className="hidden h-12 w-12 items-center justify-center hover:bg-white/10 sm:flex" aria-label="Help" title="Help"><Icon name="help" className="h-5 w-5" /></Link>
          <div className="relative">
            <button
              onClick={() => setMenu(!menu)}
              aria-expanded={menu}
              aria-label={`Account manager for ${role.person}`}
              className="flex h-12 items-center gap-2 px-3 hover:bg-white/10"
            >
              <span className="hidden text-right leading-tight lg:block">
                <span className="block text-sm">{role.person}</span>
                <span className="block text-xs text-white/80">{role.name}</span>
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C7E0F4] text-sm font-semibold text-[#0F548C]">{initials}</span>
            </button>
            {menu && (
              <div className="absolute right-2 top-12 w-72 rounded-lg bg-white p-4 text-ink shadow-s16" role="menu">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C7E0F4] text-lg font-semibold text-[#0F548C]">{initials}</span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{role.person}</div>
                    <div className="truncate text-xs text-ink-soft">{role.loginId}</div>
                    <div className="text-xs text-ink-soft">{role.name}</div>
                  </div>
                </div>
                <button
                  role="menuitem"
                  className="btn-secondary mt-4 w-full"
                  onClick={() => { setRole(null); router.push("/"); }}
                >
                  <Icon name="signout" className="h-4 w-4" /> Switch role / sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Power Apps style site map */}
        <nav
          className={`fixed bottom-0 left-0 top-12 z-20 overflow-y-auto overflow-x-hidden border-r border-line bg-[#F0F0F0] py-2 transition-[transform,width] duration-150 lg:sticky lg:h-[calc(100vh-3rem)] lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"} ${narrow ? "w-60 lg:w-12" : "w-60"}`}
          aria-label="Site map"
        >
          <button
            onClick={toggleCollapse}
            className="mx-1 mb-1 hidden h-9 w-10 items-center justify-center rounded hover:bg-[#E0E0E0] lg:flex"
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
          {groups.map((g) => (
            <div key={g.title || "top"} className="mb-2">
              {g.title && !narrow && <div className="px-4 pb-1 pt-3 text-xs font-semibold text-ink-soft">{g.title}</div>}
              {g.title && narrow && <div className="mx-3 my-2 border-t border-line-strong" />}
              {g.items.map((i) => {
                const active = path === i.href || path.startsWith(i.href + "/");
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    title={narrow ? i.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`relative mx-1 flex h-10 items-center gap-3 rounded px-3 text-sm ${active ? "bg-white font-semibold text-ink shadow-card" : "text-ink hover:bg-[#E0E0E0]"}`}
                  >
                    {active && <span className="absolute left-0 top-2.5 h-5 w-[3px] rounded-full bg-brand" aria-hidden="true" />}
                    <Icon name={i.icon} className={`h-5 w-5 shrink-0 ${active ? "text-brand" : "text-ink-soft"}`} />
                    <span className={narrow ? "lg:sr-only" : "truncate"}>{i.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        {open && <div className="fixed inset-0 top-12 z-10 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="min-w-0 flex-1 p-3 sm:p-5">
            <SectionGuide />
            {children}
          </main>
          <footer className="border-t border-line bg-white px-5 py-2.5 text-xs text-ink-soft">
            Prototype – sample data only. Final system built on Microsoft Power Platform and Azure.
          </footer>
        </div>
      </div>
      <GridEnhancer />
    </div>
  );
}
