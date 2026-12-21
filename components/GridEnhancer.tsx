"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Adds Dataverse-style behaviour to every grid on the page without touching page logic:
// sortable column headers (click to sort, click again to reverse) and row selection (click a row).
export function GridEnhancer() {
  const path = usePathname();

  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;

    // A cell can give its own sort value (e.g. a USD equivalent) in data-sort-value.
    const text = (row: Element, i: number) => { const c = row.children[i]; return (c?.getAttribute("data-sort-value") ?? c?.textContent ?? "").trim(); };
    const val = (s: string) => {
      const n = Number(s.replace(/[^0-9.\-]/g, ""));
      const d = Date.parse(s);
      if (/^\s*[-\d.,$%A-Z]*\d[\d.,%]*\s*$/i.test(s) && !Number.isNaN(n)) return n;
      if (!Number.isNaN(d) && /\d{4}|\w{3} \d/.test(s)) return d;
      return s.toLowerCase();
    };

    const setup = () => {
      main.querySelectorAll("table").forEach((table) => {
        const head = table.tHead?.rows[0];
        const body = table.tBodies[0];
        if (!head || !body || table.dataset.enhanced || table.hasAttribute("data-nosort")) return;
        table.dataset.enhanced = "1";
        Array.from(head.cells).forEach((th, i) => {
          if (!th.textContent?.trim()) return;
          th.setAttribute("data-sortable", "");
          th.setAttribute("tabindex", "0");
          th.setAttribute("aria-sort", "none");
          const sort = () => {
            const dir = th.getAttribute("data-sort") === "asc" ? "desc" : "asc";
            Array.from(head.cells).forEach((c) => { c.removeAttribute("data-sort"); c.setAttribute("aria-sort", "none"); });
            th.setAttribute("data-sort", dir);
            th.setAttribute("data-arrow", dir === "asc" ? "▲" : "▼");
            th.setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending");
            const rows = Array.from(body.rows).filter((r) => r.cells.length === head.cells.length);
            rows.sort((a, b) => {
              const x = val(text(a, i)), y = val(text(b, i));
              const r = x < y ? -1 : x > y ? 1 : 0;
              return dir === "asc" ? r : -r;
            });
            rows.forEach((r) => body.appendChild(r));
          };
          th.addEventListener("click", sort);
          th.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sort(); } });
        });
        body.addEventListener("click", (e) => {
          const t = e.target as HTMLElement;
          if (t.closest("a,button,input,select,textarea,label")) return;
          const row = t.closest("tr");
          if (!row || row.parentElement !== body) return;
          const on = row.getAttribute("aria-selected") === "true";
          Array.from(body.rows).forEach((r) => r.removeAttribute("aria-selected"));
          if (!on) row.setAttribute("aria-selected", "true");
        });
      });
    };

    setup();
    const obs = new MutationObserver(setup);
    obs.observe(main, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [path]);

  return null;
}
