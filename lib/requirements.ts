// Master list of client requirements, taken only from the three client documents.
// Edit freely. "screens" are app routes; "step" is the prototype build step that delivers it.

export const BUILT_UP_TO = 21; // highest prototype build step delivered so far — bump this with each step

export type Area = "AI" | "TM" | "RL" | "GV";
export const AREAS: Record<Area, string> = {
  AI: "AI tender bot",
  TM: "Tender management",
  RL: "Readiness Library",
  GV: "Governance & security",
};

export const DOCS = {
  G: "AI Tender Construction Guide v1.1",
  R: "Readiness Library Architecture v1.0",
  D: "Tender Management Architecture deck v1.2",
} as const;

export type Requirement = {
  id: string;
  area: Area;
  name: string;
  text: string;
  source: string; // document + section
  screens: string[];
  step: number;
  notInPrototype?: string; // reason, when the prototype can't truly show it
};

export const REQUIREMENTS: Requirement[] = [
  // ---------- AI tender bot ----------
  { id: "AI-01", area: "AI", name: "Approved source catalogue", text: "Collect opportunities only from approved external sources, each with name, jurisdiction, URL/API, access method, terms, scan frequency, owner and status.", source: `${DOCS.G} §3 (C01), §4.1`, screens: ["/sources"], step: 4 },
  { id: "AI-02", area: "AI", name: "Risk-tiered scan frequency", text: "Scan sources daily overnight (FSMPC decision; the guide suggested 4-hourly for high priority), respecting source terms and rate limits.", source: `${DOCS.G} §4.1`, screens: ["/sources", "/config"], step: 4 },
  { id: "AI-03", area: "AI", name: "Connector health states", text: "Track connector health as Active, Degraded, Suspended or Retired; suspend on repeated authentication or parsing failures.", source: `${DOCS.G} §4.1`, screens: ["/sources"], step: 4 },
  { id: "AI-04", area: "AI", name: "Unresolved sources on hold", text: "Do not activate ambiguous sources (SEIAPI/SKIAPI, DECEM) until the business owner confirms them; use manual intake meanwhile.", source: `${DOCS.G} Annex B`, screens: ["/sources"], step: 4 },
  { id: "AI-05", area: "AI", name: "Live portal connectors", text: "Prefer official APIs, RSS/Atom feeds and email-to-queue ingestion; browser automation only where approved.", source: `${DOCS.G} §4.1, B.1`, screens: ["/sources"], step: 4, notInPrototype: "Real portal connections are part of the live build (Azure Functions)." },
  { id: "AI-06", area: "AI", name: "Discovery with change detection", text: "Retrieve listings and documents, and mark each item New, Changed, Unchanged or Withdrawn. Notices outside the country scope (FSM first) are skipped and listed.", source: `${DOCS.G} §4.2`, screens: ["/discovery"], step: 5 },
  { id: "AI-07", area: "AI", name: "Source traceability", text: "Every extracted fact keeps its source URL or identifier, retrieval timestamp and document reference.", source: `${DOCS.G} §2, §4.2`, screens: ["/discovery"], step: 5 },
  { id: "AI-08", area: "AI", name: "File validation and malware scan", text: "Validate file types and scan attachments; quarantine failures with no AI processing.", source: `${DOCS.G} §4.2 step 3`, screens: [], step: 5, notInPrototype: "Malware scanning runs in the live Azure pipeline." },
  { id: "AI-09", area: "AI", name: "Duplicate detection", text: "Identify duplicates across portals using source ID, buyer, title, closing date and document fingerprint.", source: `${DOCS.G} §3 (C05), §6.1`, screens: ["/discovery"], step: 5 },
  { id: "AI-10", area: "AI", name: "Structured extraction", text: "Extract identity, buyer, schedule, commercial, scope, eligibility and document fields into a versioned schema. Value and currency are stored as written in the tender, with no conversion (FSMPC decision).", source: `${DOCS.G} §4.3`, screens: ["/discovery/detail"], step: 6 },
  { id: "AI-11", area: "AI", name: "No invented values", text: "Missing values stay null and are shown to reviewers as gaps; the service must not invent information.", source: `${DOCS.G} §4.3`, screens: ["/discovery/detail"], step: 6 },
  { id: "AI-12", area: "AI", name: "Confidence and AI metadata", text: "Record extractor and model version, confidence and timestamp; low-confidence results route to review.", source: `${DOCS.G} §2, §4.3`, screens: ["/discovery/detail"], step: 6 },
  { id: "AI-13", area: "AI", name: "Mandatory gates first", text: "Evaluate mandatory gates (jurisdiction, still open, sector, registration, conflict, subcontracting / JV allowed) before any weighted score. Jurisdiction: Micronesian region only, FSM first; other Micronesian countries are switched on later (FSMPC decision).", source: `${DOCS.G} §4.4`, screens: ["/screening"], step: 7 },
  { id: "AI-14", area: "AI", name: "Weighted fit score", text: "Score 0–100 with approved weights: strategic 25, technical 25, commercial 20, delivery 15, partner 10, schedule 5.", source: `${DOCS.G} §4.4`, screens: ["/screening"], step: 7 },
  { id: "AI-15", area: "AI", name: "Routing thresholds", text: "Route 75–100 to Priority Review, 50–74 to Standard Review, below 50 to Archive/Monitor.", source: `${DOCS.G} §4.4`, screens: ["/screening"], step: 7 },
  { id: "AI-16", area: "AI", name: "Score rationale and evidence", text: "Store each criterion’s result, weight, rationale and evidence, never only the total.", source: `${DOCS.G} §4.4`, screens: ["/screening"], step: 7 },
  { id: "AI-17", area: "AI", name: "Controlled overrides", text: "A failed gate or uncertain high-impact value can only be overridden with a recorded reason by an authorised role.", source: `${DOCS.G} §4.4`, screens: ["/screening"], step: 7 },
  { id: "AI-18", area: "AI", name: "Draft prequalification report", text: "Generate an evidence-linked DRAFT report (summary, scope, deadlines, requirements, score, gaps, risks, recommendation) for the committee, editable with audit history.", source: `${DOCS.G} §4.5`, screens: ["/screening/report"], step: 8 },
  { id: "AI-19", area: "AI", name: "Controlled gateway writes", text: "Write to the internal database only through an IT-controlled gateway with schema checks, idempotency and an approval token.", source: `${DOCS.G} §4.5, §5.2`, screens: [], step: 9, notInPrototype: "The API gateway and approval tokens are part of the live Azure build." },

  // ---------- Tender management ----------
  { id: "TM-01", area: "TM", name: "Master tender database", text: "One governed system of record per tender: ID, owner, deadline, stage, scores, risks and decisions.", source: `${DOCS.D} (Register & Decide); ${DOCS.G} §5.1`, screens: ["/tenders"], step: 9 },
  { id: "TM-02", area: "TM", name: "Status model with history", text: "Discovered → Extracted → Screened → Analyst Review → Committee Review → Bid / No-Bid / Qualify Further (Gate 3) → Pursuit or Closed; every change logs actor, time, prior and new status, and reason.", source: `${DOCS.G} §7.1`, screens: ["/tenders"], step: 9 },
  { id: "TM-03", area: "TM", name: "Non-progression recorded", text: "Tenders that fail screening or qualification are recorded as non-progression, not deleted.", source: `${DOCS.D} (Tender Database Architecture)`, screens: ["/tenders"], step: 9 },
  { id: "TM-04", area: "TM", name: "Analyst review", text: "Bid Managers validate extraction, correct fields, assess evidence and submit for review.", source: `${DOCS.G} §7`, screens: ["/tenders/review"], step: 10 },
  { id: "TM-05", area: "TM", name: "Human bid / no-bid decision", text: "The Functional Leads owns the Gate 3 Bid / No-Bid decision; AI output is advisory and labelled draft.", source: `${DOCS.G} §2, §7; ${DOCS.D}`, screens: ["/committee"], step: 11 },
  { id: "TM-06", area: "TM", name: "Decision conditions and Qualify Further", text: "Decisions record conditions and reason; Qualify Further needs an owner and a review date; No-Bid retains its rationale.", source: `${DOCS.G} §7.1; ${DOCS.D}`, screens: ["/committee"], step: 11 },
  { id: "TM-07", area: "TM", name: "Tender workspace", text: "A workspace per approved tender with SharePoint documents and linked registers.", source: `${DOCS.D} (Prepare & Submit)`, screens: ["/workspaces"], step: 12 },
  { id: "TM-08", area: "TM", name: "Bid stages", text: "Track the 9 gates: Intake, Qualification, Bid / No-Bid, Mobilization, Solution & Estimate, Commercial & Risk (ORCA), Submission, Win / Loss and Close Out.", source: `${DOCS.D} (Prepare & Submit; Tender Database Architecture)`, screens: ["/workspaces"], step: 12 },
  { id: "TM-09", area: "TM", name: "Bid registers and checklists", text: "Sanction, RACI, deviation register, financial template, budget verification, compliance & risk checklist and tender completion checklist.", source: `${DOCS.D} (Tender Database Architecture)`, screens: ["/workspaces"], step: 12 },
  { id: "TM-10", area: "TM", name: "Submission approval", text: "Human submission approval before submit; retain the receipt; allow withdraw with a recorded reason.", source: `${DOCS.D} (Prepare & Submit; Tender Database Architecture)`, screens: ["/workspaces"], step: 12 },
  { id: "TM-11", area: "TM", name: "Outcome and close-out", text: "Record won, lost or cancelled; produce a closing report and retain the archive.", source: `${DOCS.D} (Outcome & Handover)`, screens: ["/workspaces"], step: 13 },
  { id: "TM-12", area: "TM", name: "Handover to projects", text: "Hand over won tenders to SENSEI / P3MO with handover instructions.", source: `${DOCS.D} (Outcome & Handover); ${DOCS.G} §1`, screens: ["/workspaces"], step: 13 },
  { id: "TM-13", area: "TM", name: "SENSEI integration", text: "Two-way exchange with SENSEI (tenders out, project updates back). SENSEI is vendor-hosted with no API, so a scheduled file exchange is used.", source: `${DOCS.G} §12`, screens: [], step: 13, notInPrototype: "SENSEI has no API: the live build uses a scheduled file exchange; the prototype shows the export and import." },

  // ---------- Readiness Library ----------
  { id: "RL-01", area: "RL", name: "One front page", text: "A central front page with global search, category navigation, quick links, recently updated, frequently used, access guidance and owner contacts.", source: `${DOCS.R} §3.1`, screens: ["/home", "/library"], step: 3 },
  { id: "RL-02", area: "RL", name: "Navigation categories", text: "Corporate, Policies & Systems, Technical, Commercial & Contract and HR as navigation views, not duplicate storage.", source: `${DOCS.R} §3.2`, screens: ["/library"], step: 14 },
  { id: "RL-03", area: "RL", name: "Linked source libraries", text: "Link to Governance & Admin, P3MO, ETP, Procurement, KM, HSSE, AMMO, HR and Energy Solutions; documents stay in their owning library.", source: `${DOCS.R} §3.4, §4.1`, screens: ["/library"], step: 14 },
  { id: "RL-04", area: "RL", name: "Required metadata", text: "Title, type, business unit, owner, classification, project, effective date, review date, status, version, retention, related system, keywords.", source: `${DOCS.R} §4.2`, screens: ["/library/browse"], step: 15 },
  { id: "RL-05", area: "RL", name: "Information classification", text: "General, Internal, Confidential and Highly Restricted, each with its minimum control.", source: `${DOCS.R} §5.1`, screens: ["/library/browse"], step: 15 },
  { id: "RL-06", area: "RL", name: "Security-trimmed search", text: "Users only see results they may access; restricted titles are not exposed in navigation.", source: `${DOCS.R} §8`, screens: ["/library/browse"], step: 15 },
  { id: "RL-07", area: "RL", name: "Filters", text: "Filter by business unit, document type, owner, project, status and review date.", source: `${DOCS.R} §8`, screens: ["/library/browse"], step: 15 },
  { id: "RL-08", area: "RL", name: "Document status and review", text: "Draft, Under Review, Approved, Superseded and Archived statuses, with owner and review-date reminders.", source: `${DOCS.R} §7`, screens: ["/library/browse"], step: 15 },
  { id: "RL-09", area: "RL", name: "Confidential access request", text: "Access denied → request with reason → owner approves or declines → IT adds to the security group → recorded.", source: `${DOCS.R} §6, §11`, screens: ["/library/browse", "/access"], step: 16 },
  { id: "RL-10", area: "RL", name: "Temporary access expiry", text: "Temporary access has an expiry date and is reviewed or removed automatically.", source: `${DOCS.R} §6`, screens: ["/access"], step: 16 },
  { id: "RL-11", area: "RL", name: "Related systems", text: "Controlled links to Power BI, Sensei, Petrox, CARL and SCADA; destination sign-in stays authoritative.", source: `${DOCS.R} §3.5, §9`, screens: ["/systems"], step: 17 },
  { id: "RL-12", area: "RL", name: "Reusable knowledge feeds bids", text: "Approved templates and evidence flow into bids; curated lessons and validated evidence flow back.", source: `${DOCS.D} (Readiness Library)`, screens: ["/workspaces", "/library"], step: 12 },
  { id: "RL-13", area: "RL", name: "Content migration", text: "Inventory, de-duplicate and migrate documents with reconciliation and a pilot sample.", source: `${DOCS.R} §12`, screens: [], step: 14, notInPrototype: "Migration of real documents happens in the live SharePoint build." },

  // ---------- Governance & security ----------
  { id: "GV-01", area: "GV", name: "One front door", text: "A SharePoint front page and Power Apps portal with role-based navigation, search, tasks and dashboards.", source: `${DOCS.D} (User Access)`, screens: ["/", "/home"], step: 1 },
  { id: "GV-02", area: "GV", name: "Named roles", text: "Bid Manager, Functional Leads, Framework Owner (ETP), Data Owner, Application Owner, ITM / FM-CP&T and Service Owner, each with defined permissions.", source: `${DOCS.G} §7; ${DOCS.R} §5.2`, screens: ["/", "/home"], step: 1 },
  { id: "GV-03", area: "GV", name: "Least-privilege access", text: "Each role sees and does only what it needs; links never grant access.", source: `${DOCS.G} §2, §6; ${DOCS.R} §2`, screens: ["/", "/home"], step: 1 },
  { id: "GV-04", area: "GV", name: "Business-approved configuration", text: "Sources, weights (total 100), thresholds, notification rules, the country scope and the FSMPC-approved exchange-rate table are version-controlled configuration with approval and rollback.", source: `${DOCS.G} §2, Annex A`, screens: ["/config"], step: 18 },
  { id: "GV-05", area: "GV", name: "Dashboards", text: "Pipeline, bid costs, win rate, deadline and risk visibility from governed records. Totals are in USD, converted from each tender’s own currency with the FSMPC-approved rate table (FSMPC decision).", source: `${DOCS.D} (Power BI)`, screens: ["/dashboard"], step: 19 },
  { id: "GV-06", area: "GV", name: "Operational monitoring", text: "Run, connector, extraction, scoring, approval and write metrics; daily, weekly and monthly reviews.", source: `${DOCS.G} §8, §11`, screens: ["/dashboard"], step: 19 },
  { id: "GV-07", area: "GV", name: "Audit trail", text: "Immutable logs for retrieval, extraction, scoring, edits, approvals, access changes and internal writes.", source: `${DOCS.G} §6; ${DOCS.R} §7`, screens: ["/audit"], step: 20 },
  { id: "GV-08", area: "GV", name: "Human oversight of AI", text: "Clear AI disclosure; reviewers can inspect evidence, edit output and reject recommendations.", source: `${DOCS.G} §6`, screens: ["/discovery/detail", "/screening"], step: 6 },
  { id: "GV-09", area: "GV", name: "Accessible, responsive UI", text: "Review interface aligned to WCAG 2.1 AA; tested on desktop and supported mobile layouts.", source: `${DOCS.G} §8; ${DOCS.R} §8`, screens: ["/", "/home"], step: 1 },
  { id: "GV-10", area: "GV", name: "Identity and secrets", text: "Entra ID with MFA, managed workload identity, secrets in a managed vault, no shared accounts.", source: `${DOCS.G} §5.2, §6`, screens: [], step: 1, notInPrototype: "Real sign-in and secret management are part of the live Microsoft build." },
  { id: "GV-11", area: "GV", name: "Prompt and model safety", text: "Prompt-injection filtering, tool allowlist, output schema and threat-scenario testing.", source: `${DOCS.G} §6, §6.1`, screens: [], step: 6, notInPrototype: "The prototype uses sample data, with no live AI model." },
  { id: "GV-12", area: "GV", name: "Service levels", text: "99.5% availability, RPO 24h/1h, RTO 8h, extraction within 15 minutes, review screen under 3 seconds.", source: `${DOCS.G} §8`, screens: [], step: 1, notInPrototype: "Uptime and recovery targets apply to the production service." },
  { id: "GV-13", area: "GV", name: "Separate environments", text: "Development, test and production use different credentials, data stores and endpoints.", source: `${DOCS.G} §2`, screens: [], step: 1, notInPrototype: "Environment set-up is part of the live build." },
  { id: "GV-14", area: "GV", name: "Retention and disposal", text: "Classification, retention and secure disposal per the approved records schedule.", source: `${DOCS.G} §6; ${DOCS.R} §7`, screens: [], step: 1, notInPrototype: "Retention policies are configured in the live Microsoft 365 tenant." },
];

export type Status = "Built" | "Planned" | "Not in prototype";

export function statusOf(r: Requirement): Status {
  if (r.notInPrototype) return "Not in prototype";
  return r.step <= BUILT_UP_TO ? "Built" : "Planned";
}

export function statusLabel(r: Requirement): string {
  const s = statusOf(r);
  return s === "Planned" ? `Planned (step ${r.step})` : s;
}

export function reqsForScreen(href: string): Requirement[] {
  return REQUIREMENTS.filter((r) => r.screens.includes(href));
}

export function reqsForScreens(hrefs: string[]): Requirement[] {
  return REQUIREMENTS.filter((r) => r.screens.some((s) => hrefs.includes(s)));
}

export const reqById = (id: string) => REQUIREMENTS.find((r) => r.id === id);
