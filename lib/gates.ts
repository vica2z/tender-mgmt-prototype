// The 9-gate tender lifecycle from the Renewable Energy EPC Readiness Framework v1.3 (section 8).
export type Gate = { n: number; name: string; short: string; output: string; decision: string; owner: string; screen: string };

export const GATES: Gate[] = [
  { n: 1, name: "Opportunity Intake", short: "Intake", output: "Opportunity Profile", decision: "Enter initial qualification or decline", owner: "Bid Manager", screen: "Discovery feed · Opportunity detail" },
  { n: 2, name: "Initial Qualification", short: "Qualification", output: "Initial Qualification Checklist and evidence-gap register", decision: "Qualify further, proceed to Gate 3, or No-Bid", owner: "Bid Manager", screen: "Screening & scoring (knock-out gates)" },
  { n: 3, name: "Bid / No-Bid Decision", short: "Bid / No-Bid", output: "Weighted scorecard, risk register, recommendation", decision: "Bid, Qualify Further or No-Bid", owner: "Functional Leads", screen: "Draft report · Analyst review · Committee queue" },
  { n: 4, name: "Bid Mobilization and Authorization", short: "Mobilization", output: "Approved bid plan, compliance matrix, RACI, bid budget", decision: "Authorize (sanction) the Bid Mobilization plan", owner: "Bid Sponsor", screen: "Bid workspaces" },
  { n: 5, name: "Solution, Compliance and Estimate Development", short: "Solution & Estimate", output: "Design basis, schedules, priced BOQ, draft proposal", decision: "Release for review, return for correction, or stop", owner: "Bid Manager", screen: "Bid workspaces" },
  { n: 6, name: "Commercial, Contractual and Risk Review", short: "Commercial & Risk (ORCA)", output: "6.1 internal review; 6.2 ORCA final review and signed checklist", decision: "Approve, approve with conditions, revise or No-Bid", owner: "Bid Manager + ORCA", screen: "Bid workspaces" },
  { n: 7, name: "Submission and Clarification Control", short: "Submission", output: "Portal confirmation, submitted version, clarification log", decision: "Respond, escalate, negotiate or withdraw", owner: "Bid Manager", screen: "Bid workspaces" },
  { n: 8, name: "Win or Loss", short: "Win / Loss", output: "Handover pack (win) or win/loss review (loss)", decision: "Negotiate to contract, or record lessons", owner: "Bid Manager", screen: "Bid workspaces" },
  { n: 9, name: "Close Out", short: "Close Out", output: "Bid Completion report, archive, Sponsor close-out meeting", decision: "Sponsor sign-off of the closed tender", owner: "Bid Sponsor", screen: "Bid workspaces" },
];

// Gates handled inside a bid workspace (4–9). A workspace's `stage` is an index into this list.
export const WS_GATES = GATES.slice(3);

// Framework wording for the Gate 3 decision; stored values stay Bid / Qualify Further / No-Bid.
export const DECISION_LABEL: Record<string, string> = { Go: "Bid", Hold: "Qualify Further", "No-Go": "No-Bid" };
export const decisionLabel = (d: string) => DECISION_LABEL[d] ?? d;

// Which framework gate a tender status belongs to.
const STATUS_GATE: Record<string, number> = { Discovered: 1, Extracted: 1, Screened: 2, "Analyst Review": 3, "Committee Review": 3, Hold: 3, Go: 4, Pursuit: 5, "No-Go": 3, Closed: 9 };
export const statusGate = (s: string) => STATUS_GATE[s];
export const statusLabel = (s: string) => decisionLabel(s);
