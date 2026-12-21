"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ROLES, type RoleId } from "@/lib/roles";
import { DEMO, DEMO_INTRO } from "@/lib/help";
import { useRole } from "@/components/RoleProvider";
import { reqsForScreens } from "@/lib/requirements";

export default function LoginPage() {
  const { role, setRole, stage, setStage, ready } = useRole();
  const router = useRouter();

  useEffect(() => {
    if (ready && role) router.replace("/home");
  }, [ready, role, router]);

  const nextStage = DEMO.find((d) => d.n === stage + 1) ?? null;
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = ROLES.find((x) => x.loginId.toLowerCase() === loginId.trim().toLowerCase() && x.password === password);
    if (!r) { setError("Login ID or password is wrong. Use one of the demo logins below."); return; }
    setError("");
    signIn(r.id, nextStage?.role === r.id ? nextStage.n : undefined);
  };

  const fill = (id: RoleId) => {
    const r = ROLES.find((x) => x.id === id)!;
    setLoginId(r.loginId); setPassword(r.password); setError("");
    if (typeof window !== "undefined") document.getElementById("login-id")?.focus();
  };

  const signIn = (id: RoleId, n?: number) => {
    // From a role card: jump to that role's next demo step after the current one (or its first).
    const s = n ?? (DEMO.find((d) => d.role === id && d.n > stage) ?? DEMO.find((d) => d.role === id))!.n;
    setStage(s);
    setRole(id);
    router.push("/home");
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-12 items-center bg-brand px-4 font-semibold text-white">Tender Management</header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10">
        <div>
          <h1 className="text-3xl font-semibold">Sign in</h1>
          <p className="mt-2 max-w-3xl text-ink-soft">
            Prototype sign-in. In the live system you sign in with your Microsoft account (Entra ID) and your role comes from your security group.
          </p>
          <p className="mt-1 max-w-3xl text-xs text-ink-soft">Visits to this prototype are logged (IP address, approximate location, browser and pages viewed) to support the review.</p>
        </div>

        <form onSubmit={submit} className="card flex flex-col gap-4 sm:flex-row sm:items-end" aria-label="Sign in form">
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="login-id" className="text-sm font-semibold">Login ID</label>
            <input id="login-id" value={loginId} onChange={(e) => setLoginId(e.target.value)} autoComplete="username"
              className="rounded-md border border-line px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand" placeholder="e.g. owner@demo.local" />
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <label htmlFor="login-pw" className="text-sm font-semibold">Password</label>
            <input id="login-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
              className="rounded-md border border-line px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand" />
          </div>
          <button type="submit" className="btn-primary whitespace-nowrap">Sign in</button>
          {error && <p className="text-sm text-red-700 sm:basis-full" role="alert">{error}</p>}
        </form>

        <section className="card border-2 border-brand/40" aria-labelledby="walk">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="walk" className="text-xl font-semibold">Demo walkthrough – start here</h2>
            {stage > 0 && (
              <button onClick={() => setStage(0)} className="text-sm text-ink-soft underline hover:text-ink">Restart walkthrough</button>
            )}
          </div>
          <ul className="mt-2 space-y-1 text-sm text-ink-soft">
            {[...DEMO_INTRO, "Type the login ID and password in the form above, click “Fill login” to fill it for you, or click “Start step” to sign in at once."].map((t) => <li key={t}>{t}</li>)}
          </ul>
          <ol className="mt-4 divide-y divide-line">
            {DEMO.map((d) => {
              const done = d.n < stage;
              const cur = d.n === stage;
              const isNext = nextStage?.n === d.n;
              return (
                <li key={d.n} className={`flex flex-wrap items-center gap-4 py-3 ${isNext ? "-mx-2 rounded-md bg-brand-light px-2" : ""}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-ink-soft text-white" : "bg-brand text-white"}`}>{d.n}</span>
                  <div className="min-w-[220px] flex-1">
                    <div className="font-semibold">
                      Sign in as {d.title}
                      {done && <span className="ml-2 text-xs font-normal text-ink-soft">(done)</span>}
                      {cur && <span className="ml-2 text-xs font-normal text-ink-soft">(last signed in)</span>}
                      {isNext && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">Recommended next</span>}
                    </div>
                    <div className="text-sm leading-6 text-ink-soft">{d.todo}</div>
                    <Creds id={d.role} />
                    <div className="mt-1 text-xs text-ink-soft">
                      <span className="font-semibold">Step {d.n} covers:</span>{" "}
                      <span className="font-mono">{reqsForScreens(d.screens.filter((h) => h !== "/home")).map((r) => r.id).join(", ") || "—"}</span>
                    </div>
                  </div>
                  <button onClick={() => fill(d.role)} className="btn-secondary">Fill login</button>
                  <button onClick={() => signIn(d.role, d.n)} className={isNext ? "btn-primary" : "btn-secondary"}>Start step {d.n}</button>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="roles">
          <h2 id="roles" className="mb-3 text-lg font-semibold">Or sign in as any role</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((r) => {
              const nums = DEMO.filter((d) => d.role === r.id).map((d) => d.n);
              const isNext = nextStage?.role === r.id;
              return (
                <li key={r.id}>
                  <button
                    onClick={() => signIn(r.id)}
                    className={`card flex h-full w-full flex-col gap-1 text-left transition hover:ring-2 hover:ring-brand focus:outline-none focus:ring-2 focus:ring-brand ${isNext ? "ring-2 ring-brand" : ""}`}
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      {nums.map((n) => (
                        <span key={n} className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{n}</span>
                      ))}
                      {isNext && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">Recommended next</span>}
                    </span>
                    <span className="mt-1 text-base font-semibold">{r.name}</span>
                    <span className="text-sm text-ink-soft">{r.person}</span>
                    <span className="mt-1 text-sm">{r.description}</span>
                    <Creds id={r.id} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
      <footer className="px-4 py-3 text-xs text-ink-soft">Prototype – sample data only.</footer>
    </div>
  );
}

function Creds({ id }: { id: RoleId }) {
  const r = ROLES.find((x) => x.id === id)!;
  return (
    <span className="relative mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-6">
      <span>Login ID: <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-ink">{r.loginId}</code></span>
      <span>Password: <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-ink">{r.password}</code></span>
    </span>
  );
}
