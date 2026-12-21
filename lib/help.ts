// All in-app help text lives here. Edit freely: plain, short English; every step starts with a verb.
import type { RoleId } from "./roles";

/* ---------- Guided demo order (login page) ---------- */

export type DemoStage = {
  n: number;
  role: RoleId;
  title: string;
  todo: string;
  screens: string[]; // hrefs visited in this stage, in order
};

export const DEMO: DemoStage[] = [
  { n: 1, role: "owner", title: "Framework Owner (ETP)", todo: "Check the scoring configuration and the source catalogue.", screens: ["/home", "/config", "/sources"] },
  { n: 2, role: "analyst", title: "Bid Manager", todo: "Run a scan, check a tender and its score, then submit the draft report for Gate 3.", screens: ["/home", "/sources", "/discovery", "/discovery/detail", "/screening", "/screening/report", "/tenders/review", "/tenders"] },
  { n: 3, role: "committee", title: "Functional Leads", todo: "Open the committee queue and record a Bid decision (Gate 3) with conditions.", screens: ["/home", "/committee"] },
  { n: 4, role: "analyst", title: "Bid Manager (again)", todo: "Prepare the bid in the workspace and submit it.", screens: ["/home", "/workspaces"] },
  { n: 5, role: "staff", title: "Bid Sponsor", todo: "Browse the Readiness Library, hit “Access denied” and request access.", screens: ["/home", "/library", "/library/browse", "/access", "/systems"] },
  { n: 6, role: "it", title: "ITM / FM-CP&T", todo: "Approve the access request and check the audit trail.", screens: ["/home", "/access", "/audit"] },
  { n: 7, role: "owner", title: "Framework Owner (ETP)", todo: "View the dashboard to see the whole pipeline.", screens: ["/home", "/dashboard"] },
];

export const DEMO_INTRO = [
  "Sign in as each role in the order below. Together the steps tell one story: a tender is found, scored, approved, bid for and reported on.",
  "Click “i” at the top right of any screen for step-by-step help.",
  "To change role, click your name at the top right, then “Switch role / sign out”.",
];

/* ---------- Per-screen help ("i" button) ---------- */

export type ScreenHelp = {
  title: string;
  purpose: string;
  buildStep: number; // prototype build step that delivers this screen
  proves: string;
  steps: Partial<Record<RoleId, string[]>> & { default: string[] };
};

export const SCREENS: Record<string, ScreenHelp> = {
  "/home": {
    title: "Home",
    purpose: "Your front door: search, quick links, your tasks and the tender pipeline.",
    buildStep: 3,
    proves: "One front page with search and role-based navigation.",
    steps: {
      default: ["Check the menu on the left: it shows only what your role may use.", "Type in the search box to find tenders or documents.", "Click a task in “My tasks” to open it."],
      analyst: ["Check “My tasks” for tenders waiting for your review.", "Click “Source catalogue” in the menu to start a scan.", "Use the search box to find any tender by title or buyer."],
      committee: ["Check “My tasks” for tenders waiting for a decision.", "Click “Committee queue” in the menu to open them."],
      owner: ["Check the pipeline tiles for tenders at each gate (Gate 1 to Gates 4–9).", "Click “Configuration” to review scoring rules.", "Click “Dashboard” for the full picture."],
      it: ["Check “My tasks” for access requests to action.", "Click “Access requests” to open them.", "Click “Audit trail” to review activity."],
      staff: ["Click “Library” to browse approved documents.", "Use the search box to find a document by name."],
    },
  },
  "/sources": {
    title: "Source catalogue",
    purpose: "The approved list of external tender portals the AI bot scans.",
    buildStep: 4,
    proves: "Only approved sources are scanned; each has an owner, priority, scan frequency and health status.",
    steps: {
      default: ["Check the list of 25 portals and their groups.", "Check the priority and scan frequency of each.", "Check the health status: Active, Degraded, Suspended or Retired.", "In the scan profile, check the countries: green is scanned now (FSM), amber is switched on later (other Micronesian countries), struck through is not scanned (PICs, SIDS, Oceania)."],
      owner: ["Check each portal’s priority (High, Standard or Hold).", "Check that unconfirmed portals (SEIAPI, DECEM) show “Hold”.", "Check the scan frequency: daily overnight at 02:00, as agreed with FSMPC.", "Check the countries in the scan profile: FSM first, other Micronesian countries later."],
      analyst: ["Check the four MVP portals: World Bank, ADB, SPC and UN.", "Click “Run scan now”.", "Check the result: notices outside the country scope are skipped.", "Click “Discovery feed” in the menu to see what the scan found."],
      it: ["Check the health status of each connector.", "Check that failing connectors show “Degraded” or “Suspended”."],
    },
  },
  "/discovery": {
    title: "Discovery feed",
    purpose: "Tenders found by the latest scan, marked new, changed, unchanged or withdrawn.",
    buildStep: 5,
    proves: "Every tender keeps its source link and retrieval time (source traceability).",
    steps: {
      default: ["Check the tenders found by the last scan: all are in FSM or regional notices that cover FSM.", "Filter by New, Changed or Withdrawn.", "Click a tender to open its AI-extracted details.", "Scroll to “Skipped by the country scope”: notices outside the scope are not registered."],
      analyst: [
        "Filter by “New”.",
        "Click a tender to open the opportunity detail.",
        "Check each extracted field and its evidence link.",
        "Check fields marked “Not stated”: the AI never invents values.",
        "Click “Screening & scoring” to see its score.",
        "Scroll to “Skipped by the country scope”: notices outside FSM are listed but not registered.",
      ],
    },
  },
  "/screening": {
    title: "Screening & scoring",
    purpose: "Mandatory gates first, then a 0–100 weighted fit score with routing.",
    buildStep: 7,
    proves: "Gates run before scoring, including the field 23 subcontracting / JV knock-out check; eligibility is checked against FSMPC’s capability register (Met, Not met, Unknown); every criterion keeps its weight, rationale and evidence; overrides need a reason.",
    steps: {
      default: ["Check the mandatory gates: Pass or Fail. “Eligible jurisdiction” passes for FSM or a regional notice that covers FSM.", "Check the weighted score breakdown.", "Check the routing: Priority Review 75–100, Standard 50–74, Archive below 50."],
      analyst: [
        "Check that all mandatory gates show Pass.",
        "If “Subcontracting / JV allowed” shows Fail (try TND-2026-017), click “Confirm No-Bid” and give a reason.",
        "In “Eligibility check”, check each requirement: Met, Not met or Unknown (try TND-2026-004). Change any wrong result, then click “Confirm eligibility check”.",
        "Check the score breakdown and the rationale for each criterion.",
        "Click “Open draft report”.",
      ],
      committee: ["Check the gates and score of each tender in review.", "Check the reason on any override."],
      owner: ["Check that the score uses the approved weights.", "Try an override and see that it needs a reason."],
    },
  },
  "/tenders": {
    title: "Tender register",
    purpose: "Every tender, its status and its gate (1–9), from Discovered to Pursuit or Closed.",
    buildStep: 9,
    proves: "One governed record per tender; every status change logs actor, time and reason.",
    steps: {
      default: ["Check the status and Gate tag of each tender.", "Check the Value column: each tender keeps its own currency, with the USD equivalent below it.", "Filter by status, owner or deadline.", "Click a tender to open its record and history."],
      analyst: ["Find the tender you just submitted.", "Check its status is now “Committee Review” (Gate 3).", "Check the Value column: values in EUR, AUD or NZD show the USD equivalent below.", "Click it to see the history of every change."],
    },
  },
  "/committee": {
    title: "Committee queue",
    purpose: "Tenders waiting for the Gate 3 Bid / No-Bid decision by the Functional Leads.",
    buildStep: 11,
    proves: "The bid / no-bid decision is made by people; AI output is advisory only.",
    steps: {
      default: ["Click a tender in the queue.", "Check the draft report, score and evidence.", "Select Bid, Qualify Further or No-Bid.", "Add conditions and a reason.", "Click “Record decision”."],
      committee: [
        "Click the tender the Bid Manager submitted.",
        "Check the draft report, score and evidence.",
        "Select “Bid”.",
        "Type a condition, e.g. “Confirm partner before bid”.",
        "Click “Record decision”.",
      ],
    },
  },
  "/workspaces": {
    title: "Bid workspaces",
    purpose: "Run Gates 4–9 for an approved tender: Mobilization, Solution & Estimate, Commercial & Risk (ORCA), Submission, Win / Loss and Close Out.",
    buildStep: 12,
    proves: "A governed path from approval to submission, with human submission approval; the Gate 4 checklist is built from the tender’s required documents (field 22).",
    steps: {
      default: ["Open the workspace for an approved tender.", "Work through Gates 4–9: Mobilization to Close Out.", "Click “Request submission approval”."],
      analyst: [
        "Open the workspace for the tender approved at Gate 3.",
        "Check the 9-gate bar: Gates 1–3 are done, the current gate is blue.",
        "In “Compliance & budget”, tick each required document (built from field 22 of the tender) and the compliance checklist; check the budget and RACI.",
        "Click “Request submission approval”, then “Demo: simulate ORCA sign-off and management endorsement”.",
        "Click “Submit bid” (Gate 7), then record the outcome (Gate 8) and close out (Gate 9).",
      ],
    },
  },
  "/library": {
    title: "Readiness Library",
    purpose: "One front page for approved company documents, kept in their own source libraries.",
    buildStep: 14,
    proves: "Links don’t grant access; search only shows what you may see (security trimming).",
    steps: {
      default: ["Type in the search box, or select a category.", "Select a source library to see its documents.", "Check “Recently updated” and “Frequently used”."],
      staff: ["Click any category to open Library browse.", "Follow the steps on the next screen to request access."],
    },
  },
  "/access": {
    title: "Access requests",
    purpose: "Request, approve and track access to confidential documents.",
    buildStep: 16,
    proves: "The document owner approves; IT grants and records it; temporary access expires.",
    steps: {
      default: ["Check your access requests and their status."],
      staff: [
        "Check the document is already selected (from Access denied).",
        "Type your business reason and set the expiry date.",
        "Click “Submit request”.",
        "Check its status is “Waiting for owner”.",
        "Click “Demo: simulate owner approval”.",
      ],
      it: [
        "Find the request from Bid Sponsor.",
        "Check the owner has approved it.",
        "Click “Grant access”.",
        "Check the group, approval reference and expiry are recorded.",
      ],
    },
  },
  "/systems": {
    title: "Related systems",
    purpose: "Links to Power BI, SENSEI, Petrox, CARL and SCADA.",
    buildStep: 17,
    proves: "Each system keeps its own sign-in; a link never grants access.",
    steps: { default: ["Check the list of related systems.", "Click “Open” on a tile, then “Continue”.", "Sign in on the system’s own screen.", "See the permission check: some roles are allowed, others are denied.", "If allowed, open a preview of the system."] },
  },
  "/dashboard": {
    title: "Dashboard",
    purpose: "Pipeline, win rate, deadlines and connector health at a glance. Totals are in USD.",
    buildStep: 19,
    proves: "Monitoring and reporting from governed records; each tender keeps its own currency and totals are converted with the FSMPC exchange-rate table.",
    steps: {
      default: ["Check the pipeline by gate.", "Check “Pipeline value”: a USD total, converted from each tender’s own currency with the FSMPC rates.", "Check upcoming deadlines: values in other currencies show the USD equivalent below.", "Check connector health and quality metrics."],
      owner: ["Find the tender from this demo in the pipeline.", "Check “Pipeline value”: TND-2026-016 (FJD) is left out until FJD has a rate in Configuration.", "Check the win rate and bid costs.", "Check connector health."],
    },
  },
  "/config": {
    title: "Configuration",
    purpose: "Business-approved settings: scoring weights, thresholds, scan frequency, notifications, country scope and the exchange-rate table.",
    buildStep: 18,
    proves: "Settings, the country scope (FSM first) and exchange rates are versioned and approved, not hard-coded.",
    steps: {
      default: ["Check the scoring weights total 100.", "Check the routing thresholds.", "Check the country scope: FSM now, other Micronesian countries later.", "Check the version history.", "Check the exchange-rate table at the bottom: units of each currency per 1 USD."],
      owner: [
        "Check the weights: strategic 25, technical 25, commercial 20, delivery 15, partner 10, schedule 5.",
        "Change a weight and see the total must stay 100.",
        "Check the thresholds: 75 Priority, 50 Standard.",
        "Type a reason and click “Approve”; a new version is published.",
        "Check the version history; click “Roll back to this” to undo.",
        "Under “Country scope”, tick Palau, type a reason and click “Approve”. In the Discovery feed, the Palau notice now shows “In scope now”.",
        "Scroll to “Exchange-rate table”: TND-2026-016 is in FJD, which has no rate yet.",
        "Click “Add FJD”, type the rate (e.g. 2.25) and click “Add to the table”.",
        "Type a reason and click “Approve as rates v2”. TND-2026-016 now shows a USD value in the register and Dashboard.",
      ],
    },
  },
  "/audit": {
    title: "Audit trail",
    purpose: "Who did what and when, across the whole system.",
    buildStep: 20,
    proves: "Immutable logs for retrieval, extraction, scoring, edits, approvals and access changes.",
    steps: {
      default: ["Check the latest activity.", "Filter by user, action or date."],
      it: ["Filter by “Access”.", "Check the access you just granted is logged with the approval reference.", "Filter by “Decision” to see Gate 3 decisions: Bid, Qualify Further or No-Bid."],
    },
  },
};

SCREENS["/coverage"] = {
  title: "Requirement coverage",
  purpose: "Every client requirement, where the prototype covers it and its status.",
  buildStep: 1,
  proves: "Each client requirement is traced to a screen and build step, or marked as part of the live build.",
  steps: {
    default: [
      "Check the summary: total, built, planned and not in prototype.",
      "Filter by area or status.",
      "Click a screen name to open that screen.",
      "Click “Export to CSV” to download the table.",
    ],
  },
};

SCREENS["/discovery/detail"] = {
  title: "Opportunity detail",
  purpose: "The AI-extracted fields for one tender, each with its evidence and confidence.",
  buildStep: 6,
  proves: "All 23 specification fields with evidence; 17 are required before screening; notice fields are read directly, document fields carry AI confidence; missing values stay “Not stated”; value and currency stay as written, with a USD equivalent for reports.",
  steps: {
    default: ["Check each extracted field and its evidence link.", "Check fields marked “Not stated”.", "On the “Commercial” tab, check the value and currency as written, and the USD equivalent under them.", "Check the AI confidence and model version."],
    analyst: [
      "Check each extracted field against its evidence link.",
      "Check fields marked “Not stated”: the AI never invents values.",
      "Fields marked “Required” (17 of the 23 fields) must have a value before you can confirm. Try TND-2026-007.",
      "On the “Commercial” tab, fields 15 and 16 keep the value and currency as written; the USD equivalent under them is for reports only. Try TND-2026-004 (EUR).",
      "Click “Edit” to add or correct a value; your change is logged.",
      "Click “Confirm extraction”.",
      "Click “Screening & scoring” to see its score.",
    ],
  },
};

SCREENS["/screening/report"] = {
  title: "Draft prequalification report",
  purpose: "An evidence-linked DRAFT report for the Functional Leads, generated from the extraction and score.",
  buildStep: 8,
  proves: "The report is labelled draft, editable with history, and sent to the committee by a person.",
  steps: {
    default: ["Read the summary, requirements, score and risks.", "Check the evidence links."],
    analyst: ["Read each section of the draft.", "Click “Edit” to change the text; edits are logged.", "Click “Submit to committee” for the Gate 3 decision."],
    committee: ["Read the draft and its evidence.", "Open the Committee queue to record a decision."],
  },
};

SCREENS["/tenders/review"] = {
  title: "Analyst review",
  purpose: "Validate the AI output, assess the evidence and submit the tender to the committee.",
  buildStep: 10,
  proves: "A Bid Manager checks and signs off every tender before the committee sees it.",
  steps: {
    default: ["Select a tender in the review queue.", "Check the flags, extraction, score and report."],
    analyst: [
      "Select a tender in the review queue.",
      "Resolve the flags shown in yellow.",
      "Open the extraction, score and draft report to check them.",
      "Tick every item in the review checklist.",
      "Write your assessment and choose the tender owner.",
      "Click “Submit to committee”.",
    ],
  },
};

SCREENS["/library/browse"] = {
  title: "Library browse",
  purpose: "Find documents by category, library and metadata. You only see what your role may open.",
  buildStep: 15,
  proves: "Required metadata, classification and security-trimmed search; links never grant access.",
  steps: {
    default: ["Select a category or source library.", "Filter by business unit, type, status or classification.", "Click a document to open its details."],
    staff: [
      "Check that you only see General documents.",
      "Click the link in “Link shared with you”.",
      "Check that you get “Access denied”.",
      "Click “Request access”.",
    ],
  },
};

export function helpFor(path: string): { href: string; help: ScreenHelp } | null {
  const href = Object.keys(SCREENS)
    .filter((h) => path === h || path.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];
  return href ? { href, help: SCREENS[href] } : null;
}

/* ---------- Section guides (top of each menu section) ---------- */

export const SECTIONS: Record<string, { hrefs: string[]; steps: string[] }> = {
  "AI tender bot": {
    hrefs: ["/sources", "/discovery", "/screening"],
    steps: [
      "Open “Source catalogue” and check the approved portals.",
      "Click “Run scan now”.",
      "Open “Discovery feed” and click a new tender.",
      "Check the AI-extracted fields and their evidence links.",
      "Open “Screening & scoring” and check the gates and score.",
      "Open the draft report, edit it and submit it to the committee.",
    ],
  },
  "Tender management": {
    hrefs: ["/tenders", "/committee", "/workspaces"],
    steps: [
      "Open “Tender register” and find a tender.",
      "Check its status and history.",
      "Open “Committee queue” (Functional Leads role) for Gate 3 and record Bid, Qualify Further or No-Bid.",
      "Open “Bid workspaces” and work through Gates 4–6.",
      "Request submission approval (ORCA sign-off), then submit at Gate 7.",
      "Record the outcome (Gate 8), close out (Gate 9) and hand over won tenders to SENSEI / P3MO.",
    ],
  },
  "Readiness Library": {
    hrefs: ["/library", "/access", "/systems"],
    steps: [
      "Open “Library” and select a category.",
      "Filter and open a document.",
      "Click a confidential document to see “Access denied”.",
      "Open “Access requests” and submit a request.",
      "Open “Related systems” to see linked systems.",
    ],
  },
  "Admin & governance": {
    hrefs: ["/dashboard", "/config", "/audit", "/coverage"],
    steps: [
      "Open “Dashboard” for the pipeline and health metrics.",
      "Open “Configuration” to review weights and thresholds.",
      "Open “Audit trail” to check who did what and when.",
      "Open “Requirement coverage” to see which screen meets each client requirement.",
    ],
  },
};

export function sectionFor(path: string): string | null {
  for (const [name, s] of Object.entries(SECTIONS)) if (s.hrefs.some((h) => path === h || path.startsWith(h + "/"))) return name;
  return null;
}
