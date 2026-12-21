// Demo-only state kept in the browser session so actions on one screen show on the others.
import type { TenderStatus } from "./data";

export const SUBMIT_KEY = "tmp-submitted-to-committee";
export const DECISION_KEY = "tmp-committee-decisions";

export type Decision = {
  decision: "Go" | "No-Go" | "Hold";
  conditions: string;
  reason: string;
  holdOwner?: string;
  reviewDate?: string;
  by: string;
  at: string;
  /** Gate where the decision was made: 2 for a Bid Manager No-Bid at Initial Qualification, otherwise the Gate 3 committee decision. */
  gate?: number;
};

function read<T>(key: string, fallback: T): T {
  try { const v = sessionStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export const getSubmitted = () => read<string[]>(SUBMIT_KEY, []);
export const getDecisions = () => read<Record<string, Decision>>(DECISION_KEY, {});
export function saveDecision(id: string, d: Decision) {
  write(DECISION_KEY, { ...getDecisions(), [id]: d });
}

/** The status a tender has after the demo actions taken in this session. */
export function liveStatus(id: string, base: TenderStatus, submitted: string[], decisions: Record<string, Decision>): TenderStatus {
  if (decisions[id]) return decisions[id].decision;
  if (submitted.includes(id) && ["Screened", "Analyst Review"].includes(base)) return "Committee Review";
  return base;
}
