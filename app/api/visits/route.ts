import { NextResponse, type NextRequest } from "next/server";
import { clearVisits, listVisits, storageKind } from "@/lib/visitLog";

// Reads or clears the visitor log. Needs the private key set in Vercel as VISITOR_LOG_KEY,
// so people who only have the prototype password cannot see who else visited.
export const dynamic = "force-dynamic";

function denied(req: NextRequest) {
  const key = process.env.VISITOR_LOG_KEY;
  if (!key) return NextResponse.json({ error: "no-key" }, { status: 503 });
  if (req.headers.get("x-visitor-key") !== key) return NextResponse.json({ error: "wrong-key" }, { status: 401 });
  return null;
}

export async function GET(req: NextRequest) {
  const bad = denied(req);
  if (bad) return bad;
  try {
    return NextResponse.json({ storage: storageKind(), visits: await listVisits() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Visitor log: could not read", e);
    return NextResponse.json({ error: "storage" }, { status: 502 });
  }
}

export async function DELETE(req: NextRequest) {
  const bad = denied(req);
  if (bad) return bad;
  try {
    await clearVisits();
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    console.error("Visitor log: could not clear", e);
    return NextResponse.json({ error: "storage" }, { status: 502 });
  }
}
