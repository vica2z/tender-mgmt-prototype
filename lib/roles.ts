export type RoleId = "analyst" | "committee" | "owner" | "it" | "staff";

export type Role = {
  id: RoleId;
  name: string;
  person: string;
  description: string;
};

export const ROLES: Role[] = [
  { id: "analyst", name: "Tender Analyst", person: "Alex Morgan", description: "Validate AI extraction, correct fields, prepare reports and bids." },
  { id: "committee", name: "Tender Committee", person: "Sam Rivera", description: "Make and record go / no-go / hold decisions." },
  { id: "owner", name: "Business Owner", person: "Jordan Lee", description: "Own screening policy, weights, thresholds and source priorities." },
  { id: "it", name: "IT / Security", person: "Taylor Kim", description: "Administer access, gateway, audit and access requests." },
  { id: "staff", name: "General Staff", person: "Casey Patel", description: "Browse the Readiness Library and request access." },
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
