"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROLES } from "@/lib/roles";
import { useRole } from "@/components/RoleProvider";

export default function LoginPage() {
  const { role, setRole, ready } = useRole();
  const router = useRouter();

  useEffect(() => {
    if (ready && role) router.replace("/home");
  }, [ready, role, router]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-12 items-center bg-brand px-4 font-semibold text-white">Tender Management</header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-10">
        <div>
          <h1 className="text-3xl font-semibold">Sign in</h1>
          <p className="mt-2 text-ink-soft">
            Prototype sign-in. In the live system you sign in with your Microsoft account (Entra ID) and your role comes from your security group.
            Pick a demo role to see what that person can see and do.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ROLES.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => { setRole(r.id); router.push("/home"); }}
                className="card flex w-full flex-col gap-1 text-left transition hover:ring-2 hover:ring-brand focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <span className="text-base font-semibold">{r.name}</span>
                <span className="text-sm text-ink-soft">{r.person}</span>
                <span className="mt-1 text-sm">{r.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </main>
      <footer className="px-4 py-3 text-xs text-ink-soft">Prototype – sample data only.</footer>
    </div>
  );
}
