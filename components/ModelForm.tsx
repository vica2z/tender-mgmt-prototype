"use client";

import { Children, isValidElement, useEffect, useRef, useState } from "react";

// Power Apps model-driven form pieces: a record header and form tabs.

export function FormHeader({ entity, title, fields }: { entity: string; title: string; fields: { label: string; value: React.ReactNode }[] }) {
  return (
    <section className="card flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between" aria-label={`${entity} header`}>
      <div className="min-w-0">
        <div className="truncate text-lg font-semibold leading-6">{title}</div>
        <div className="text-xs text-ink-soft">{entity}</div>
      </div>
      <dl className="flex flex-wrap gap-x-0 gap-y-2">
        {fields.map((f) => (
          <div key={f.label} className="min-w-[110px] border-line px-4 first:pl-0 lg:border-l lg:first:border-l lg:first:pl-4">
            <dd className="text-sm font-semibold">{f.value}</dd>
            <dt className="text-xs text-ink-soft">{f.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Tab({ children }: { id: string; label: string; count?: number; children: React.ReactNode }) {
  return <>{children}</>;
}

type TabEl = React.ReactElement<{ id: string; label: string; count?: number; children: React.ReactNode }>;

// All tab panels stay mounted (hidden when inactive), so page state and logic are unchanged.
export function FormTabs({ children, initial, label = "Form sections" }: { children: React.ReactNode; initial?: string; label?: string }) {
  const tabs = Children.toArray(children).filter(isValidElement) as TabEl[];
  const [active, setActive] = useState(initial && tabs.some((t) => t.props.id === initial) ? initial : tabs[0]?.props.id);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (initial && tabs.some((t) => t.props.id === initial)) setActive(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  useEffect(() => {
    if (!tabs.some((t) => t.props.id === active)) setActive(tabs[0]?.props.id);
  }, [tabs, active]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length].props.id;
    setActive(n); refs.current[n]?.focus();
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={label} className="no-print flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t, i) => {
          const on = t.props.id === active;
          return (
            <button
              key={t.props.id}
              ref={(el) => { refs.current[t.props.id] = el; }}
              role="tab"
              id={`tab-${t.props.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.props.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(t.props.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative shrink-0 whitespace-nowrap px-2.5 py-2.5 text-sm hover:bg-white ${on ? "font-semibold text-ink" : "text-ink-soft"}`}
            >
              {t.props.label}{t.props.count != null && <span className="ml-1 text-ink-soft">({t.props.count})</span>}
              {on && <span className="absolute inset-x-2.5 bottom-0 h-[3px] rounded-full bg-brand" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div
          key={t.props.id}
          role="tabpanel"
          id={`panel-${t.props.id}`}
          aria-labelledby={`tab-${t.props.id}`}
          hidden={t.props.id !== active}
          className="flex flex-col gap-5"
        >
          {t.props.children}
        </div>
      ))}
    </div>
  );
}
