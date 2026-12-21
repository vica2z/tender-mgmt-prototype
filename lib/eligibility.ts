// Gate 2 eligibility check (field 19): each eligibility requirement is compared with FSMPC's
// capability register (records in the Readiness Library) and marked Met, Not met or Unknown.
// The AI suggests the result; the Bid Manager confirms it. Unknown items form the evidence-gap register.
export type EligResult = "Met" | "Not met" | "Unknown";
export type EligCheck = { requirement: string; result: EligResult; evidence: string };
export type EligConfirmed = { results: EligResult[]; by: string; at: string };

export const ELIG_KEY = "tmp-eligibility";

const RULES: { test: RegExp; result: EligResult; evidence: string }[] = [
  { test: /registered legal entity|audited accounts/i, result: "Met", evidence: "Company profile 2026 (DOC-001): registered company; audited accounts 2023–2025 on file" },
  { test: /similar energy contracts/i, result: "Met", evidence: "Energy Solutions project references (DOC-027): 4 energy contracts in the last 5 years" },
  { test: /conflict of interest|debarment/i, result: "Met", evidence: "Conflict register clear; not on the World Bank or ADB debarment lists" },
  { test: /similar climate contracts/i, result: "Unknown", evidence: "DOC-027 lists 1 climate data contract; a second is not confirmed (evidence gap)" },
  { test: /similar education contracts/i, result: "Unknown", evidence: "School solar roof works in DOC-027 may count; to be confirmed (evidence gap)" },
  { test: /similar health contracts/i, result: "Not met", evidence: "No health-sector contracts on record (DOC-027)" },
  { test: /training provider/i, result: "Not met", evidence: "FSMPC is not a registered training provider (Company profile, DOC-001)" },
];

export function eligibilityChecks(reqs: string[]): EligCheck[] {
  return reqs.map((r) => {
    const rule = RULES.find((x) => x.test.test(r));
    return rule ? { requirement: r, result: rule.result, evidence: rule.evidence } : { requirement: r, result: "Unknown", evidence: "Not found in the capability register (evidence gap)" };
  });
}

/** Advisory Gate 2 outcome from the eligibility results. */
export function eligibilityOutcome(results: EligResult[]): { text: string; tone: "green" | "amber" | "red" } {
  if (results.includes("Not met")) return { text: "Not met: consider No-Bid, or a partner who meets the requirement.", tone: "red" };
  if (results.includes("Unknown")) return { text: "Evidence gap: Qualify Further until the Unknown items are confirmed.", tone: "amber" };
  return { text: "All requirements met: proceed to Gate 3.", tone: "green" };
}

export function getEligibility(): Record<string, EligConfirmed> {
  try { const v = sessionStorage.getItem(ELIG_KEY); return v ? (JSON.parse(v) as Record<string, EligConfirmed>) : {}; } catch { return {}; }
}
export function saveEligibility(id: string, c: EligConfirmed) {
  try { sessionStorage.setItem(ELIG_KEY, JSON.stringify({ ...getEligibility(), [id]: c })); } catch {}
}
