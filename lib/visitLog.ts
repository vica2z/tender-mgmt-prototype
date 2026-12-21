// Visitor log for the prototype: who opens it (IP address, approximate location, browser), when, and which panels they view.
// Server-side only. Visits are kept in Upstash Redis, added from the Vercel Marketplace: connecting the database to the
// project sets KV_REST_API_URL and KV_REST_API_TOKEN (UPSTASH_REDIS_REST_URL / _TOKEN also work).
// Without a database, local development keeps visits in memory for testing; on Vercel nothing is stored.

export type Visit = {
  at: string; // ISO time the server received the visit
  path: string;
  query: string;
  role: string | null; // demo role signed in (role id), or null on the sign-in page
  sid: string; // session: one browser tab
  vid: string; // visitor: one browser, kept between visits
  ip: string;
  country: string; // ISO 3166-1 code from the IP
  region: string; // ISO 3166-2 region code from the IP
  city: string;
  ipTz: string; // time zone from the IP
  tz: string; // time zone the browser reports
  lang: string;
  screen: string;
  ref: string; // page the visitor came from (first view of a session)
  ua: string;
  browser: string;
  os: string;
  device: string;
};

const LIST = "prototype:visits";
export const MAX_VISITS = 5000;

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

/** "redis": saved in the database · "memory": local testing only · "none": on Vercel without a database. */
export function storageKind(): "redis" | "memory" | "none" {
  if (redisConfig()) return "redis";
  return process.env.VERCEL ? "none" : "memory";
}

const mem = globalThis as unknown as { __tmpVisits?: string[] };

async function redis(path: string, body: unknown): Promise<unknown> {
  const c = redisConfig();
  if (!c) throw new Error("No Redis configured");
  const r = await fetch(c.url + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Redis HTTP ${r.status}`);
  return r.json();
}

export async function addVisit(v: Visit): Promise<void> {
  const s = JSON.stringify(v);
  const kind = storageKind();
  if (kind === "redis") await redis("/pipeline", [["LPUSH", LIST, s], ["LTRIM", LIST, "0", String(MAX_VISITS - 1)]]);
  else if (kind === "memory") mem.__tmpVisits = [s, ...(mem.__tmpVisits ?? [])].slice(0, MAX_VISITS);
}

/** Newest first. */
export async function listVisits(): Promise<Visit[]> {
  const kind = storageKind();
  let raw: string[] = [];
  if (kind === "redis") raw = ((await redis("", ["LRANGE", LIST, "0", String(MAX_VISITS - 1)])) as { result?: string[] }).result ?? [];
  else if (kind === "memory") raw = mem.__tmpVisits ?? [];
  return raw.flatMap((x) => { try { return [JSON.parse(x) as Visit]; } catch { return []; } });
}

export async function clearVisits(): Promise<void> {
  const kind = storageKind();
  if (kind === "redis") await redis("", ["DEL", LIST]);
  else if (kind === "memory") mem.__tmpVisits = [];
}

/** Browser, operating system and device type from the user-agent string. */
export function parseUA(ua: string): { browser: string; os: string; device: string } {
  const m = (re: RegExp) => ua.match(re)?.[1];
  const browser =
    m(/Edg(?:e|A|iOS)?\/(\d+)/) ? `Edge ${m(/Edg(?:e|A|iOS)?\/(\d+)/)}`
    : m(/OPR\/(\d+)/) ? `Opera ${m(/OPR\/(\d+)/)}`
    : m(/SamsungBrowser\/(\d+)/) ? `Samsung Internet ${m(/SamsungBrowser\/(\d+)/)}`
    : m(/(?:Firefox|FxiOS)\/(\d+)/) ? `Firefox ${m(/(?:Firefox|FxiOS)\/(\d+)/)}`
    : m(/CriOS\/(\d+)/) ? `Chrome ${m(/CriOS\/(\d+)/)}`
    : m(/Chrome\/(\d+)/) ? `Chrome ${m(/Chrome\/(\d+)/)}`
    : m(/Version\/(\d+)[\d.]* .*Safari/) ? `Safari ${m(/Version\/(\d+)[\d.]* .*Safari/)}`
    : ua ? "Other" : "Unknown";
  const os =
    /Windows NT 10/.test(ua) ? "Windows 10/11"
    : /Windows NT/.test(ua) ? "Windows"
    : /iPad/.test(ua) ? "iPadOS"
    : /iPhone|iPod/.test(ua) ? `iOS ${(m(/OS (\d+)_/) ?? "").trim()}`.trim()
    : /Android/.test(ua) ? `Android ${m(/Android (\d+)/) ?? ""}`.trim()
    : /CrOS/.test(ua) ? "ChromeOS"
    : /Mac OS X/.test(ua) ? "macOS"
    : /Linux/.test(ua) ? "Linux"
    : "Unknown";
  const device = /iPad|Tablet/.test(ua) ? "Tablet" : /Mobi|iPhone|Android/.test(ua) ? "Mobile" : "Desktop";
  return { browser, os, device };
}
