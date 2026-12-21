// Exchange-rate table for USD reporting (FSMPC decision, Dec 2026).
// Tender values stay in the tender's own currency, as written (fields 15 and 16). Reports, totals and the
// Dashboard show a USD equivalent from this FSMPC-approved table, kept separate from the extracted data.
// The Framework Owner (ETP) approves each new version in Configuration. Demo changes live in the browser session.
import { useEffect, useState } from "react";
import { formatDate } from "./data";

export type FxRate = { code: string; name: string; perUsd: number };
export type FxVersion = { version: string; by: string; at: string; note: string; rates: FxRate[] };

export const FX_KEY = "tmp-fx-versions";
const FX_EVENT = "tmp-fx-change";

export const FX_SEED: FxVersion[] = [
  {
    version: "v1",
    by: "Jordan Lee",
    at: "2026-12-21T10:00:00Z",
    note: "USD reporting table added – December 2026 rates from the FSMPC exchange reference",
    rates: [
      { code: "USD", name: "US dollar", perUsd: 1 },
      { code: "EUR", name: "Euro", perUsd: 0.86 },
      { code: "AUD", name: "Australian dollar", perUsd: 1.52 },
      { code: "NZD", name: "New Zealand dollar", perUsd: 1.7 },
      { code: "CNY", name: "Chinese yuan (RMB)", perUsd: 7.15 },
    ],
  },
];

/** Names offered when the Framework Owner adds a currency. */
export const CURRENCY_NAMES: Record<string, string> = {
  USD: "US dollar", EUR: "Euro", AUD: "Australian dollar", NZD: "New Zealand dollar", CNY: "Chinese yuan (RMB)",
  FJD: "Fiji dollar", PGK: "Papua New Guinean kina", SBD: "Solomon Islands dollar", VUV: "Vanuatu vatu",
  WST: "Samoan tala", TOP: "Tongan pa'anga", XPF: "CFP franc", JPY: "Japanese yen", GBP: "Pound sterling",
};

/** Currency code as used in the table. Tenders sometimes write RMB for the Chinese yuan. */
export const normCur = (c: string) => { const u = c.trim().toUpperCase(); return u === "RMB" ? "CNY" : u; };

export function getFxVersions(): FxVersion[] {
  try {
    const s = sessionStorage.getItem(FX_KEY);
    if (s) { const v = JSON.parse(s) as FxVersion[]; if (Array.isArray(v) && v.length && Array.isArray(v[0].rates)) return v; }
  } catch {}
  return FX_SEED;
}

export function saveFxVersions(v: FxVersion[]) {
  try { sessionStorage.setItem(FX_KEY, JSON.stringify(v)); } catch {}
  try { window.dispatchEvent(new Event(FX_EVENT)); } catch {}
}

/** The live (latest approved) rate table. Starts from the seed and switches to this session's copy after mount. */
export function useFx(): FxVersion {
  const [fx, setFx] = useState<FxVersion>(FX_SEED[0]);
  useEffect(() => {
    const load = () => setFx(getFxVersions()[0]);
    load();
    window.addEventListener(FX_EVENT, load);
    return () => window.removeEventListener(FX_EVENT, load);
  }, []);
  return fx;
}

export const rateOf = (fx: FxVersion, cur: string) => fx.rates.find((r) => r.code === normCur(cur));

/** USD equivalent, or null when the currency has no approved rate. */
export function toUsd(v: number, cur: string, fx: FxVersion): number | null {
  if (normCur(cur) === "USD") return v;
  const r = rateOf(fx, cur);
  return r && r.perUsd > 0 ? v / r.perUsd : null;
}

export const fmtRate = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 4 });
export const usdText = (n: number) => `USD ${Math.round(n).toLocaleString("en-US")}`;
export const fxLabel = (fx: FxVersion) => `FSMPC rates ${fx.version} of ${formatDate(fx.at)}`;
export function rateText(fx: FxVersion, cur: string): string {
  const r = rateOf(fx, cur);
  return r ? `1 USD = ${fmtRate(r.perUsd)} ${r.code}` : "";
}

/** Total in USD. Values in a currency with no approved rate are left out and listed in `missing`. */
export function sumUsd(items: { id: string; estimatedValue: number | null; currency: string }[], fx: FxVersion) {
  let total = 0;
  const missing: { id: string; currency: string }[] = [];
  for (const o of items) {
    if (o.estimatedValue == null) continue;
    const u = toUsd(o.estimatedValue, o.currency, fx);
    if (u == null) missing.push({ id: o.id, currency: normCur(o.currency) });
    else total += u;
  }
  return { total: Math.round(total), missing };
}

/** "1 tender not in the total: no FSMPC rate for FJD" style note for totals that leave values out. */
export function missingNote(missing: { id: string; currency: string }[]): string {
  if (!missing.length) return "";
  const curs = Array.from(new Set(missing.map((m) => m.currency))).join(", ");
  return `${missing.length} tender${missing.length > 1 ? "s" : ""} not in the total: no FSMPC rate for ${curs}`;
}
