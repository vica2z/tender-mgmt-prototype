// Country scope for the portal scans (FSMPC decision, Dec 2026): Micronesian region only, FSM first.
// FSM, and regional notices that cover FSM, are scanned now. The other Micronesian countries in FSMPC's
// keyword table are switched on later in Configuration (part of the approved, versioned rules).
// PICs, SIDS and Oceania from the same table are not scanned unless FSMPC decides to keep them.
import { useEffect, useState } from "react";

export const FSM_STATES = ["Yap", "Chuuk", "Pohnpei", "Kosrae"];

/** Region names that cover FSM, so regional notices that use them stay in scope. */
export const FSM_REGIONS = ["Micronesia", "North Pacific", "Regional – Micronesia"];

/** Micronesian countries that can be switched on later. `aka` lists the names used in FSMPC's table and in notices. */
export const LATER: { key: string; name: string; aka: string[] }[] = [
  { key: "Palau", name: "Palau", aka: ["Palau"] },
  { key: "RMI", name: "Marshall Islands (RMI)", aka: ["RMI", "Marshall Islands"] },
  { key: "Kiribati", name: "Kiribati", aka: ["Kiribati"] },
  { key: "Nauru", name: "Nauru", aka: ["Nauru", "Naoero (Nauru)"] },
  { key: "Guam", name: "Guam (US territory)", aka: ["Guam"] },
  { key: "CNMI", name: "Northern Mariana Islands (CNMI, US territory)", aka: ["CNMI", "Northern Mariana Islands"] },
];

/** Wider terms in FSMPC's keyword table that are not scanned unless FSMPC keeps them. */
export const NOT_SCANNED = ["Pacific Islands (PICs)", "Pacific Islands", "SIDS", "Oceania"];
export const NOT_SCANNED_LABELS = ["Pacific Islands (PICs)", "SIDS", "Oceania"];

export type CountryScope = Record<string, boolean>;
export const DEFAULT_SCOPE: CountryScope = Object.fromEntries(LATER.map((c) => [c.key, false]));

const RULES_KEY = "tmp-config-versions";

/** Country scope in the live (latest approved) rules of this browser session. */
export function getScope(): CountryScope {
  try {
    const s = sessionStorage.getItem(RULES_KEY);
    if (s) { const c = (JSON.parse(s) as { config?: { countries?: CountryScope } }[])?.[0]?.config?.countries; if (c) return { ...DEFAULT_SCOPE, ...c }; }
  } catch {}
  return DEFAULT_SCOPE;
}

export function useScope(): CountryScope {
  const [scope, setScope] = useState<CountryScope>(DEFAULT_SCOPE);
  useEffect(() => { setScope(getScope()); }, []);
  return scope;
}

export const laterOf = (name: string) => LATER.find((c) => c.aka.includes(name) || c.key === name);

/** "now": scanned now · "later": Micronesian, not switched on yet · "out": outside the Micronesian region · "off": wider term, not scanned. */
export function scopeOf(name: string, scope: CountryScope): "now" | "later" | "out" | "off" {
  if (name === "FSM" || FSM_STATES.includes(name) || FSM_REGIONS.includes(name)) return "now";
  if (NOT_SCANNED.includes(name)) return "off";
  const c = laterOf(name);
  if (c) return scope[c.key] ? "now" : "later";
  return "out";
}

/** Short label of the countries scanned now, e.g. "FSM" or "FSM, Palau". */
export const scopeLabel = (scope: CountryScope) => ["FSM", ...LATER.filter((c) => scope[c.key]).map((c) => c.key)].join(", ");
