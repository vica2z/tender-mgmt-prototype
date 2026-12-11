import { NextResponse, type NextRequest } from "next/server";

// Password-protects the whole prototype with the browser's sign-in box.
// Set PROTOTYPE_PASSWORD (and optionally PROTOTYPE_USER) in Vercel → Settings → Environment Variables.
// If PROTOTYPE_PASSWORD is not set, the site stays open (handy for local development).
export function middleware(req: NextRequest) {
  const password = process.env.PROTOTYPE_PASSWORD;
  if (!password) return NextResponse.next();
  const user = process.env.PROTOTYPE_USER || "client";

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const [u, p] = atob(header.slice(6)).split(":");
      if (u === user && p === password) return NextResponse.next();
    } catch {}
  }
  return new NextResponse("Sign in to view the Tender Management prototype.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Tender Management prototype", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
