import { NextResponse, type NextRequest } from "next/server";
import { addVisit, parseUA, type Visit } from "@/lib/visitLog";

// Records one page view. The browser sends the page, demo role and its own settings;
// Vercel adds the IP address and IP location to every request (x-real-ip, x-vercel-ip-*).
export const dynamic = "force-dynamic";

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const decode = (v: string | null) => { if (!v) return ""; try { return decodeURIComponent(v); } catch { return v; } };

export async function POST(req: NextRequest) {
  let b: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 4000) return new NextResponse(null, { status: 413 });
    b = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const path = str(b.path, 200);
  // The visitor log page itself is never logged.
  if (!path.startsWith("/") || path.startsWith("/visitors") || path.startsWith("/api")) return new NextResponse(null, { status: 204 });

  const h = req.headers;
  const ua = str(h.get("user-agent"), 400);
  const v: Visit = {
    at: new Date().toISOString(),
    path,
    query: str(b.query, 200),
    role: str(b.role, 20) || null,
    sid: str(b.sid, 20),
    vid: str(b.vid, 20),
    ip: (h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0] || "").trim().slice(0, 60),
    country: str(h.get("x-vercel-ip-country"), 4),
    region: str(h.get("x-vercel-ip-country-region"), 8),
    city: decode(h.get("x-vercel-ip-city")).slice(0, 80),
    ipTz: decode(h.get("x-vercel-ip-timezone")).slice(0, 60),
    tz: str(b.tz, 60),
    lang: str(b.lang, 20),
    screen: str(b.screen, 20),
    ref: str(b.ref, 200),
    ua,
    ...parseUA(ua),
  };
  try { await addVisit(v); } catch (e) { console.error("Visitor log: could not save a visit", e); }
  return new NextResponse(null, { status: 204 });
}
