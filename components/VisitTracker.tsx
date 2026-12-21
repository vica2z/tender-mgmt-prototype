"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

// Sends one small record per page view to /api/track: the page, the demo role signed in,
// and the browser's time zone, language and screen size. The server adds IP address and location.
// A browser marked "Don't track this browser" on the visitor log page sends nothing.
const rid = () => Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, "0");

export function VisitTracker() {
  const path = usePathname();
  const params = useSearchParams();
  const query = params?.toString() ?? "";

  useEffect(() => {
    if (!path || path.startsWith("/visitors")) return;
    try {
      if (localStorage.getItem("tmp-no-track") === "1") return;
      let vid = localStorage.getItem("tmp-visitor-id");
      if (!vid) { vid = `V-${rid()}`; localStorage.setItem("tmp-visitor-id", vid); }
      let sid = sessionStorage.getItem("tmp-visit-sid");
      const first = !sid;
      if (!sid) { sid = `S-${rid()}`; sessionStorage.setItem("tmp-visit-sid", sid); }
      const body = JSON.stringify({
        path,
        query: query ? `?${query}` : "",
        role: sessionStorage.getItem("tmp-demo-role"),
        sid,
        vid,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        lang: navigator.language,
        screen: `${window.screen.width}x${window.screen.height}`,
        ref: first ? document.referrer : "",
      });
      fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    } catch {}
  }, [path, query]);

  return null;
}
