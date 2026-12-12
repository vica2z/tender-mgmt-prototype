"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO, SCREENS, helpFor } from "@/lib/help";
import { ROLES, canSee } from "@/lib/roles";
import { useRole } from "./RoleProvider";
import { Icon } from "./Icon";
import { BUILT_UP_TO, reqsForScreen, statusLabel } from "@/lib/requirements";


export function InfoButton() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="How to use this screen"
        title="How to use this screen"
        className="cmd font-semibold text-brand"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-brand font-serif text-xs font-bold italic">i</span>
        <span className="hidden sm:inline">How to use</span>
      </button>
      {open && <HelpPanel onClose={() => setOpen(false)} />}
    </>
  );
}

function HelpPanel({ onClose }: { onClose: () => void }) {
  const path = usePathname();
  const { role, stage } = useRole();
  const found = helpFor(path);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!role) return null;

  // Demo order for this role's current stage (fallback: first stage for this role).
  const current = DEMO.find((d) => d.n === stage && d.role === role.id) ?? DEMO.find((d) => d.role === role.id);
  const order = current?.screens ?? [];
  const href = found?.href ?? path;
  const idx = order.indexOf(href);
  const prev = idx > 0 ? order[idx - 1] : null;
  const next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
  const isLast = idx === order.length - 1 && order.length > 0;
  const nextStage = current ? DEMO.find((d) => d.n === current.n + 1) : null;
  const nextRoleObj = nextStage ? ROLES.find((r) => r.id === nextStage.role) : null;
  const nextRoleName = nextRoleObj?.name ?? null;

  const allowed = canSee(role.id, path);
  const help = found?.help;
  const steps = help ? help.steps[role.id] ?? help.steps.default : [];
  const notBuilt = help && help.buildStep > BUILT_UP_TO;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-s64">
        <div className="flex items-center justify-between px-6 pb-2 pt-5">
          <h2 id="help-title" className="text-xl font-semibold">How to use this screen</h2>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded text-ink hover:bg-canvas" aria-label="Close help"><Icon name="close" className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4 text-sm">
          {!help ? (
            <p className="text-ink-soft">No help written for this screen yet.</p>
          ) : (
            <>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{help.title} · viewing as {role.name}</div>
                <p className="mt-1 text-base">{help.purpose}</p>
              </div>

              {notBuilt && (
                <div className="rounded border border-[#FDCFB4] bg-[#FDF6F3] px-3 py-2 text-[#8A3707]">Coming in step {help.buildStep}. These are the planned steps.</div>
              )}

              {!allowed ? (
                <div className="rounded border border-line bg-canvas px-3 py-3">
                  <p className="font-semibold">Your role can’t use this screen.</p>
                  <p className="mt-1">Click “Switch role” and sign in as one of these:</p>
                  <ul className="mt-2 space-y-1 font-mono text-xs">
                    {ROLES.filter((r) => canSee(r.id, href)).map((r) => (
                      <li key={r.id}><span className="font-sans font-semibold">{r.name}:</span> {r.loginId} / {r.password}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div>
                  <h3 className="mb-2 font-semibold">Steps</h3>
                  <ol className="list-decimal space-y-2 pl-5">
                    {steps.map((s) => <li key={s}>{s}</li>)}
                  </ol>
                </div>
              )}

              <div className="msgbar block">
                <h3 className="font-semibold text-brand">What to notice</h3>
                <p className="mt-1">{help.proves}</p>
              </div>

              {reqsForScreen(href).length > 0 && (
                <div>
                  <h3 className="mb-2 font-semibold">Client requirements covered</h3>
                  <ul className="space-y-2">
                    {reqsForScreen(href).map((r) => (
                      <li key={r.id} className="rounded-md border border-line px-3 py-2">
                        <span className="font-mono text-xs font-semibold text-brand">{r.id}</span> <span className="font-semibold">{r.name}</span>
                        <p className="mt-0.5 text-ink-soft">{r.text}</p>
                        <p className="mt-0.5 text-xs text-ink-faint">{r.source} · {statusLabel(r)}</p>
                      </li>
                    ))}
                  </ul>
                  <Link href="/coverage" className="mt-2 inline-block text-xs text-brand underline">See all requirements</Link>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-3 border-t border-line px-5 py-4 text-sm">
          {current && <div className="text-xs text-ink-faint">Demo step {current.n} of {DEMO.length}: {current.title} · signed in as {role.loginId}</div>}
          <div className="flex justify-between gap-3">
            {prev ? <Link href={prev} className="btn-secondary">← {SCREENS[prev]?.title ?? "Previous screen"}</Link> : <span />}
            {next && <Link href={next} className="btn-primary">{SCREENS[next]?.title ?? "Next screen"} →</Link>}
          </div>
          {isLast && (
            <div className="rounded-md bg-ink px-3 py-3 text-white">
              {nextRoleName ? (
                <>
                  Next: switch role to <b>{nextRoleName}</b> (demo step {nextStage!.n}).
                  <div className="mt-2 space-y-0.5 font-mono text-xs">
                    <div>Login ID: {nextRoleObj!.loginId}</div>
                    <div>Password: {nextRoleObj!.password}</div>
                  </div>
                </>
              ) : <>That’s the end of the demo walkthrough.</>}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
