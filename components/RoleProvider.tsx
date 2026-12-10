"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { ROLES, type Role, type RoleId } from "@/lib/roles";

type Ctx = { role: Role | null; setRole: (id: RoleId | null) => void; ready: boolean };
const RoleCtx = createContext<Ctx>({ role: null, setRole: () => {}, ready: false });

const KEY = "tmp-demo-role";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [roleId, setRoleId] = useState<RoleId | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as RoleId | null;
      if (saved && ROLES.some((r) => r.id === saved)) setRoleId(saved);
    } catch {}
    setReady(true);
  }, []);

  const setRole = (id: RoleId | null) => {
    setRoleId(id);
    try {
      if (id) localStorage.setItem(KEY, id);
      else localStorage.removeItem(KEY);
    } catch {}
  };

  const role = ROLES.find((r) => r.id === roleId) ?? null;
  return <RoleCtx.Provider value={{ role, setRole, ready }}>{children}</RoleCtx.Provider>;
}

export const useRole = () => useContext(RoleCtx);
