"use client";

import { formatMoney } from "@/lib/data";
import { fxLabel, normCur, rateText, toUsd, usdText, useFx } from "@/lib/fx";

/**
 * A tender value in its own currency (as written in the tender), with the USD equivalent
 * from the live FSMPC exchange-rate table underneath (or in brackets when `inline`).
 */
export function Money({ v, cur, inline = false, subClass = "text-ink-soft", warnClass = "text-[#8A3707]" }: {
  v: number | null;
  cur: string | null;
  inline?: boolean;
  subClass?: string;
  warnClass?: string;
}) {
  const fx = useFx();
  if (v == null || !cur) return <>{formatMoney(v, cur ?? "")}</>;
  const main = formatMoney(v, cur);
  if (normCur(cur) === "USD") return <>{main}</>;
  const usd = toUsd(v, cur, fx);
  const sub = usd == null ? "no FSMPC rate yet" : `≈ ${usdText(usd)}`;
  const title = usd == null
    ? `${normCur(cur)} is not in the FSMPC exchange-rate table, so this value has no USD equivalent and is left out of USD totals.`
    : `USD equivalent for reports, using ${fxLabel(fx)}: ${rateText(fx, cur)}`;
  const cls = usd == null ? warnClass : subClass;
  return inline ? (
    <span title={title}>{main} <span className={`text-xs ${cls}`}>({sub})</span></span>
  ) : (
    <span title={title}>{main}<span className={`block text-xs ${cls}`}>{sub}</span></span>
  );
}
