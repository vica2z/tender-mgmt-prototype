export type RoleId = "analyst" | "committee" | "owner" | "it" | "staff";

export type Role = {
  id: RoleId;
  name: string;
  person: string;
  description: string;
  loginId: string;
  password: string;
};

export const ROLES: Role[] = [
  { id: "analyst", name: "Bid Manager", person: "Alex Morgan", description: "Validate AI extraction, correct fields, prepare reports and bids.", loginId: "analyst@demo.local", password: "Analyst@123" },
  { id: "committee", name: "Functional Leads", person: "Sam Rivera", description: "Make and record bid / qualify further / no-bid decisions.", loginId: "committee@demo.local", password: "Committee@123" },
  { id: "owner", name: "Framework Owner (ETP)", person: "Jordan Lee", description: "Own screening policy, weights, thresholds and source priorities.", loginId: "owner@demo.local", password: "Owner@123" },
  { id: "it", name: "ITM / FM-CP&T", person: "Taylor Kim", description: "Administer access, gateway, audit and access requests.", loginId: "itsecurity@demo.local", password: "Security@123" },
  { id: "staff", name: "Bid Sponsor", person: "Casey Patel", description: "Browse the Readiness Library and request access.", loginId: "staff@demo.local", password: "Staff@123" },
];

export type NavItem = { label: string; href: string; icon: string; roles: RoleId[] };
export type NavGroup = { title: string; items: NavItem[] };

const ALL: RoleId[] = ["analyst", "committee", "owner", "it", "staff"];
const TENDER: RoleId[] = ["analyst", "committee", "owner", "it"];

export const NAV: NavGroup[] = [
  { title: "", items: [{ label: "Home", href: "/home", icon: "home", roles: ALL }] },
  {
    title: "AI tender bot",
    items: [
      { label: "Source catalogue", href: "/sources", icon: "globe", roles: ["analyst", "owner", "it"] },
      { label: "Discovery feed", href: "/discovery", icon: "search", roles: ["analyst", "owner"] },
      { label: "Screening & scoring", href: "/screening", icon: "score", roles: ["analyst", "owner", "committee"] },
    ],
  },
  {
    title: "Tender management",
    items: [
      { label: "Tender register", href: "/tenders", icon: "database", roles: TENDER },
      { label: "Committee queue", href: "/committee", icon: "people", roles: ["committee", "owner"] },
      { label: "Bid workspaces", href: "/workspaces", icon: "folder", roles: ["analyst", "committee", "owner"] },
    ],
  },
  {
    title: "Readiness Library",
    items: [
      { label: "Library", href: "/library", icon: "library", roles: ALL },
      { label: "Access requests", href: "/access", icon: "lock", roles: ALL },
      { label: "Related systems", href: "/systems", icon: "apps", roles: ALL },
    ],
  },
  {
    title: "Admin & governance",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "chart", roles: ["committee", "owner", "it"] },
      { label: "Configuration", href: "/config", icon: "settings", roles: ["owner", "it"] },
      { label: "Audit trail", href: "/audit", icon: "history", roles: ["owner", "it"] },
      { label: "Requirement coverage", href: "/coverage", icon: "checklist", roles: ALL },
    ],
  },
];

export function canSee(role: RoleId, href: string): boolean {
  for (const g of NAV) for (const i of g.items) if (href.startsWith(i.href)) return i.roles.includes(role);
  return true;
}

export function labelFor(href: string): string {
  for (const g of NAV) for (const i of g.items) if (href.startsWith(i.href)) return i.label;
  return "Page";
}
