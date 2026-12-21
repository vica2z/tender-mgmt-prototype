"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { FormHeader, FormTabs, Tab } from "@/components/ModelForm";
import { useRole } from "@/components/RoleProvider";
import { canSee } from "@/lib/roles";
import { OPPORTUNITIES, formatDate, formatMoney, opportunityById, sourceById, type Opportunity } from "@/lib/data";

type Field = { key: string; group: string; label: string; value: string | null; evidence: string };

// Deterministic per-field confidence so the demo looks the same every time.
function fieldConfidence(id: string, key: string, base: number, missing: boolean): number | null {
  if (missing) return null;
  let h = 0;
  for (const c of id + key) h = (h * 31 + c.charCodeAt(0)) % 997;
  return Math.max(0.55, Math.min(0.99, base + ((h % 21) - 8) / 100));
}

function fieldsOf(o: Opportunity): Field[] {
  const doc = o.documents[0]?.name ?? "Notice";
  const tor = o.documents[1]?.name ?? doc;
  return [
    { key: "sourceRef", group: "Identity", label: "Source reference", value: o.sourceRef, evidence: `${o.sourceId} notice page` },
    { key: "title", group: "Identity", label: "Title", value: o.title, evidence: `${doc} – cover page` },
    { key: "buyer", group: "Buyer", label: "Procuring entity", value: o.buyer, evidence: `${doc} – section 1` },
    { key: "country", group: "Buyer", label: "Country", value: o.country, evidence: `${doc} – section 1` },
    { key: "contactEmail", group: "Buyer", label: "Contact", value: o.contactEmail, evidence: `${doc} – section 7` },
    { key: "publishedDate", group: "Schedule", label: "Published", value: formatDate(o.publishedDate), evidence: `${o.sourceId} notice page` },
    { key: "clarificationDeadline", group: "Schedule", label: "Clarification deadline", value: o.clarificationDeadline ? formatDate(o.clarificationDeadline) : null, evidence: `${doc} – section 3` },
    { key: "closingDateTime", group: "Schedule", label: "Closing date and time", value: `${new Date(o.closingDateTime).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} (${o.timezone})`, evidence: `${doc} – section 3` },
    { key: "estimatedValue", group: "Commercial", label: "Estimated value", value: o.estimatedValue == null ? null : formatMoney(o.estimatedValue, o.currency), evidence: `${doc} – section 4` },
    { key: "procurementMethod", group: "Commercial", label: "Procurement method", value: o.procurementMethod, evidence: `${doc} – section 2` },
    { key: "sector", group: "Scope", label: "Sector / type", value: `${o.sector} · ${o.type}`, evidence: `${tor} – scope` },
    { key: "summary", group: "Scope", label: "Scope summary", value: o.summary, evidence: `${tor} – background` },
    ...o.eligibility.map((e, i) => ({ key: `elig${i}`, group: "Eligibility", label: `Requirement ${i + 1}`, value: e, evidence: `${doc} – eligibility clause ${i + 1}` })),
    { key: "subcontracting", group: "Eligibility", label: "Subcontracting / JV allowed", value: o.subcontracting === "Not stated" ? null : o.subcontracting === "No" ? "No – Gate 2 knock-out flag" : "Yes", evidence: `${doc} – instructions to bidders, JV and subcontracting clause` },
  ];
}

type Change = { field: string; from: string; to: string; reason: string; at: string };

function Detail() {
  const params = useSearchParams();
  const router = useRouter();
  const { role } = useRole();
  const id = params.get("id") ?? OPPORTUNITIES[0].id;
  const o = opportunityById(id);

  const [edits, setEdits] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [reason, setReason] = useState("");
  const [log, setLog] = useState<Change[]>([]);
  const [confirmed, setConfirmed] = useState(false);

  const fields = useMemo(() => (o ? fieldsOf(o) : []), [o]);

  if (role && !canSee(role.id, "/discovery")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Opportunity detail" />
        <div className="card max-w-xl"><h2 className="text-xl font-semibold">Access denied</h2><p className="mt-2 text-ink-soft">Click “i” to see which role can use this screen.</p></div>
      </div>
    );
  }
  if (!o) return <div className="card">Tender not found. <Link href="/discovery" className="text-brand underline">Back to Discovery feed</Link></div>;

  const canEdit = role?.id === "analyst";
  const src = sourceById(o.sourceId);
  const groups = Array.from(new Set(fields.map((f) => f.group)));
  const missing = fields.filter((f) => !(f.key in edits) && f.value == null);
  const low = fields.filter((f) => {
    const c = fieldConfidence(o.id, f.key, o.ai.confidence, f.value == null);
    return c != null && c < 0.75 && !(f.key in edits);
  });

  const save = (f: Field) => {
    if (!reason.trim() || !draft.trim()) return;
    setLog([{ field: f.label, from: edits[f.key] ?? f.value ?? "Not stated", to: draft.trim(), reason: reason.trim(), at: new Date().toISOString() }, ...log]);
    setEdits({ ...edits, [f.key]: draft.trim() });
    setEditing(null); setDraft(""); setReason("");
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={o.title} subtitle={`${o.id} · ${o.buyer} · ${src?.organisation ?? o.sourceId}`} />

      <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
        <b>AI-generated draft.</b> These fields were extracted by AI and are advisory only. A Bid Manager checks each value against its evidence before the tender is screened.
      </div>

      <FormHeader
        entity="Opportunity · AI extraction"
        title={o.id}
        fields={[
          { label: "Overall confidence", value: <span className={o.ai.confidence < 0.75 ? "text-[#8A3707]" : ""}>{Math.round(o.ai.confidence * 100)}%</span> },
          { label: "Not stated", value: missing.length },
          { label: "Low-confidence fields", value: low.length },
          { label: `Model · ${o.ai.model}`, value: o.ai.extractorVersion },
          { label: o.ai.needsReview && !confirmed ? "Routed to human review" : "Review complete", value: new Date(o.ai.processedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) },
        ]}
      />

      <FormTabs label="Opportunity form">
      {groups.map((g) => (
        <Tab key={g} id={`g-${g}`} label={g} count={fields.filter((f) => f.group === g).length}>
        <section className="card p-0" aria-labelledby={`g-${g}`}>
          <h2 id={`g-${g}`} className="border-b border-line px-5 py-3 text-base font-semibold">{g}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-ink-soft">
                <tr>
                  <th scope="col" className="px-5 py-2" style={{ width: "20%" }}>Field</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "38%" }}>Extracted value</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "24%" }}>Evidence</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "10%" }}>Confidence</th>
                  <th scope="col" className="px-5 py-2" style={{ width: "8%" }}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {fields.filter((f) => f.group === g).map((f) => {
                  const edited = f.key in edits;
                  const value = edited ? edits[f.key] : f.value;
                  const conf = fieldConfidence(o.id, f.key, o.ai.confidence, f.value == null);
                  const isLow = !edited && conf != null && conf < 0.75;
                  return (
                    <tr key={f.key} className={`align-top ${value == null ? "bg-amber-50/60" : ""}`}>
                      <th scope="row" className="px-5 py-3 text-left font-semibold">{f.label}</th>
                      <td className="px-5 py-3">
                        {editing === f.key ? (
                          <div className="flex flex-col gap-2">
                            <label className="sr-only" htmlFor={`v-${f.key}`}>New value</label>
                            <input id={`v-${f.key}`} value={draft} onChange={(e) => setDraft(e.target.value)} className="rounded-md border border-line px-3 py-1.5" />
                            <label className="text-xs font-semibold" htmlFor={`r-${f.key}`}>Reason for change (required)</label>
                            <input id={`r-${f.key}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Checked against addendum 1" className="rounded-md border border-line px-3 py-1.5" />
                            <div className="flex gap-2">
                              <button onClick={() => save(f)} disabled={!draft.trim() || !reason.trim()} className="btn-primary px-3 py-1.5 disabled:opacity-50">Save</button>
                              <button onClick={() => setEditing(null)} className="btn-secondary px-3 py-1.5">Cancel</button>
                            </div>
                          </div>
                        ) : value == null ? (
                          <span className="font-semibold text-amber-900">Not stated – check the source</span>
                        ) : (
                          <span>
                            {value}
                            {edited && <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">Edited by analyst</span>}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <a href={o.sourceUrl} target="_blank" rel="noreferrer" className="text-brand underline">{f.evidence}</a>
                      </td>
                      <td className="px-5 py-3">
                        {edited ? <span className="text-xs text-ink-soft">Human-verified</span>
                          : conf == null ? <span className="text-xs text-ink-soft">—</span>
                          : <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${isLow ? "bg-amber-100 text-amber-900" : "bg-green-100 text-green-900"}`}>{Math.round(conf * 100)}%{isLow ? " · check" : ""}</span>}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {canEdit && editing !== f.key && !confirmed && (
                          <button onClick={() => { setEditing(f.key); setDraft(value ?? ""); setReason(""); }} className="text-sm text-brand underline">Edit</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        </Tab>
      ))}

      <Tab id="docs" label="Documents" count={o.documents.length}>
      <section className="card" aria-labelledby="docs-h">
        <h2 id="docs-h" className="text-base font-semibold">Documents</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {o.documents.map((d) => (
            <li key={d.hash} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
              <span><b>{d.name}</b> <span className="font-mono text-xs text-ink-soft">{d.hash}</span></span>
              <a href={o.sourceUrl} target="_blank" rel="noreferrer" className="text-brand underline">Open evidence</a>
            </li>
          ))}
        </ul>
      </section>
      </Tab>

      <Tab id="log" label="Change log" count={log.length}>
      {log.length === 0 && <div className="card text-sm text-ink-soft">No changes yet. When an analyst edits a field, the old value, new value, reason, person and time appear here.</div>}
      {log.length > 0 && (
        <section className="card" aria-labelledby="log-h">
          <h2 id="log-h" className="text-base font-semibold">Change log</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {log.map((c, i) => (
              <li key={i} className="py-2">
                <b>{c.field}</b>: “{c.from}” → “{c.to}”
                <div className="text-xs text-ink-soft">Reason: {c.reason} · {role?.person} · {new Date(c.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
      </Tab>
      </FormTabs>

      <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {confirmed ? (
          <p role="status" className="font-semibold text-green-800">Extraction confirmed by {role?.person}. The tender moves on to screening.</p>
        ) : canEdit ? (
          <p className="text-sm text-ink-soft">
            {missing.length + low.length > 0
              ? `Check ${missing.length} “Not stated” and ${low.length} low-confidence field(s), then confirm.`
              : "All fields checked. Confirm to send this tender to screening."}
          </p>
        ) : (
          <p className="text-sm text-ink-soft">Read-only for your role. A Bid Manager confirms extractions.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {canEdit && !confirmed && <button onClick={() => setConfirmed(true)} className="btn-primary">Confirm extraction</button>}
          <button onClick={() => router.push(`/screening?id=${o.id}`)} className={confirmed ? "btn-primary" : "btn-secondary"}>Screening & scoring →</button>
        </div>
      </section>
    </div>
  );
}

export default function OpportunityDetailPage() {
  return (
    <Suspense fallback={<div className="card">Loading…</div>}>
      <Detail />
    </Suspense>
  );
}
