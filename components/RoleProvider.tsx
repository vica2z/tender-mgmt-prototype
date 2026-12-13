"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { ROLES, type Role, type RoleId } from "@/lib/roles";

type Ctx = {
  role: Role | null;
  setRole: (id: RoleId | null) => void;
  stage: number; // current demo walkthrough stage (0 = not started)
  setStage: (n: number) => void;
  ready: boolean;
};
const RoleCtx = createContext<Ctx>({ role: null, setRole: () => {}, stage: 0, setStage: () => {}, ready: false });

const KEY = "tmp-demo-role";
const STAGE_KEY = "tmp-demo-stage";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [roleId, setRoleId] = useState<RoleId | null>(null);
  const [stage, setStageState] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      localStorage.removeItem(KEY); // older builds remembered the login
      const saved = sessionStorage.getItem(KEY) as RoleId | null;
      if (saved && ROLES.some((r) => r.id === saved)) setRoleId(saved);
      const s = Number(localStorage.getItem(STAGE_KEY) || 0);
      if (Number.isFinite(s)) setStageState(s);
    } catch {}
    setReady(true);
  }, []);

  const setRole = (id: RoleId | null) => {
    setRoleId(id);
    try {
      // Login lasts only for this browser tab: a new visit must sign in again.
      if (id) sessionStorage.setItem(KEY, id);
      else sessionStorage.removeItem(KEY);
    } catch {}
  };

  const setStage = (n: number) => {
    setStageState(n);
    try { localStorage.setItem(STAGE_KEY, String(n)); } catch {}
  };

  const role = ROLES.find((r) => r.id === roleId) ?? null;
  return <RoleCtx.Provider value={{ role, setRole, stage, setStage, ready }}>{children}</RoleCtx.Provider>;
}

export const useRole = () => useContext(RoleCtx);
