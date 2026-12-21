// Typed access to the mock data in /data. Sample data only — no real tenders, clients or staff.
import sourcesJson from "@/data/sources.json";
import opportunitiesJson from "@/data/opportunities.json";
import scoresJson from "@/data/scores.json";
import libraryJson from "@/data/library.json";
import usersJson from "@/data/users.json";
import auditJson from "@/data/audit.json";
import type { RoleId } from "./roles";

export type Priority = "High" | "Standard" | "Low" | "Hold";
export type Health = "Active" | "Degraded" | "Suspended" | "Retired";

export type Source = {
  id: string;
  organisation: string;
  group: string;
  reference: string;
  accessNote: string;
  priority: Priority;
  scanFrequency: string;
  accessMethod: string;
  health: Health;
  mvp: boolean;
  owner: string;
  termsReviewed: boolean;
  lastScan: string | null;
  itemsLastScan: number;
  status: string;
};

export type TenderStatus =
  | "Discovered" | "Extracted" | "Screened" | "Analyst Review" | "Committee Review"
  | "Go" | "No-Go" | "Hold" | "Pursuit" | "Closed";

export const STATUS_FLOW: TenderStatus[] = [
  "Discovered", "Extracted", "Screened", "Analyst Review", "Committee Review", "Go", "No-Go", "Hold", "Pursuit", "Closed",
];

export type Opportunity = {
  id: string;
  sourceId: string;
  sourceRef: string;
  title: string;
  buyer: string;
  country: string;
  sector: string;
  type: string;
  /** Field 3 – mapped to RFP, RFQ, ITB, EOI, Prequalification or Other. */
  noticeType: "RFP" | "RFQ" | "ITB" | "EOI" | "Prequalification" | "Other";
  /** Field 4 – project name and ID (null = not stated). */
  projectName: string | null;
  projectId: string | null;
  /** Field 20 – portal, email or physical. */
  submissionMethod: string | null;
  /** Field 21 – amount or percentage and form, or "None required". */
  bidSecurity: string | null;
  /** Field 22 – documents the bid must include. */
  requiredDocuments: string[] | null;
  summary: string;
  publishedDate: string;
  clarificationDeadline: string | null;
  closingDateTime: string;
  timezone: string;
  currency: string;
  estimatedValue: number | null;
  procurementMethod: string;
  eligibility: string[];
  /** Field 23 – whether the tender allows subcontracting or joint ventures. "No" raises a Gate 2 knock-out flag. */
  subcontracting: "Yes" | "No" | "Not stated";
  contactEmail: string | null;
  documents: { name: string; type: string; hash: string; retrieved: string }[];
  sourceUrl: string;
  retrievedAt: string;
  changeStatus: "New" | "Changed" | "Unchanged" | "Withdrawn";
  duplicateOf: string | null;
  status: TenderStatus;
  owner: string | null;
  missingFields: string[];
  ai: { extractorVersion: string; model: string; confidence: number; processedAt: string; needsReview: boolean };
};

/** Plain names for fields listed in missingFields. */
export const FIELD_LABEL: Record<string, string> = {
  projectName: "Project name and ID",
  contactEmail: "Buyer contact",
  clarificationDeadline: "Clarification deadline",
  estimatedValue: "Estimated value",
  bidSecurity: "Bid security",
  requiredDocuments: "Required documents",
};
export const fieldLabel = (k: string) => FIELD_LABEL[k] ?? k;

/** Notice types (field 3) in full. */
export const NOTICE_TYPE: Record<string, string> = { RFP: "Request for Proposal", RFQ: "Request for Quotation", ITB: "Invitation to Bid", EOI: "Expression of Interest", Prequalification: "Prequalification", Other: "Other" };

export type Score = {
  opportunityId: string;
  ruleSetVersion: string;
  gates: { gate: string; result: "Pass" | "Fail"; evidence: string }[];
  allGatesPass: boolean;
  criteria: { criterion: string; key: string; weight: number; score: number; rationale: string; evidence: string }[];
  total: number | null;
  routing: string;
  override: { by: string; role: string; reason: string; at: string } | null;
};

export type Classification = "General" | "Internal" | "Confidential" | "Highly Restricted";

export type LibraryDoc = {
  id: string;
  title: string;
  type: string;
  category: string;
  library: string;
  businessUnit: string;
  owner: string;
  classification: Classification;
  project: string | null;
  effectiveDate: string;
  reviewDate: string;
  status: "Draft" | "Under Review" | "Approved" | "Superseded" | "Archived";
  version: string;
  retention: string;
  relatedSystem: string | null;
  keywords: string[];
};

export type Library = {
  categories: { id: string; name: string }[];
  libraries: { id: string; name: string; owner: string; custodian: string }[];
  classifications: { name: Classification; visibleTo: RoleId[] }[];
  documents: LibraryDoc[];
  relatedSystems: { name: string; purpose: string }[];
};

export type User = { id: string; name: string; role: RoleId; title: string; loginId: string | null };
export type AuditEntry = { id: string; at: string; actor: string; action: string; detail: string; target: string };

export const SOURCES = sourcesJson as Source[];
export const OPPORTUNITIES = opportunitiesJson as Opportunity[];
export const SCORES = scoresJson as Score[];
export const LIBRARY = libraryJson as Library;
export const USERS = usersJson as User[];
export const AUDIT = (auditJson as AuditEntry[]).slice().sort((a, b) => b.at.localeCompare(a.at));

export const WEIGHTS = { strategic: 25, technical: 25, commercial: 20, delivery: 15, partner: 10, schedule: 5 } as const;
export const THRESHOLDS = { priority: 75, standard: 50 } as const;

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);
export const opportunityById = (id: string) => OPPORTUNITIES.find((o) => o.id === id);
export const scoreFor = (id: string) => SCORES.find((s) => s.opportunityId === id);

export function canSeeDoc(role: RoleId, doc: LibraryDoc): boolean {
  return LIBRARY.classifications.find((c) => c.name === doc.classification)?.visibleTo.includes(role) ?? false;
}

export function formatMoney(v: number | null, cur: string): string {
  if (v == null) return "Not stated";
  return `${cur} ${v.toLocaleString("en-US")}`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "Not stated";
  const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export const DATA_SUMMARY = {
  sources: SOURCES.length,
  mvpSources: SOURCES.filter((s) => s.mvp).length,
  opportunities: OPPORTUNITIES.length,
  scored: SCORES.length,
  documents: LIBRARY.documents.length,
  libraries: LIBRARY.libraries.length,
  users: USERS.length,
  audit: AUDIT.length,
};
