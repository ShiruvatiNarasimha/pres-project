"use client";

import { useState } from "react";
import type { Resource } from "@/lib/resources";

const TYPE_LABEL: Record<Resource["type"], string> = {
  exercise: "Exercise",
  tip: "Tip",
  article: "Article",
  helpline: "Helpline",
};

export default function ResourceCard({
  resource: r,
  compact = false,
  defaultOpen = false,
}: {
  resource: Resource;
  compact?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <article className={`res-card res-${r.type}${compact ? " res-compact" : ""}`}>
      <p className="res-type">{TYPE_LABEL[r.type]}</p>
      <h3 className="res-title">{r.title}</h3>
      <p className="res-desc">{r.description}</p>

      {r.type === "helpline" && r.phone && (
        <p className="res-phone">
          <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>Call {r.phone}</a>
          {r.hours && <span>{r.hours}</span>}
        </p>
      )}

      {r.steps && (
        <>
          {open && (
            <ol className="res-steps">
              {r.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          )}
          <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? "Hide steps" : "Show steps"}
          </button>
        </>
      )}

      {r.url && r.type !== "helpline" && (
        <a className="link-btn" href={r.url} target="_blank" rel="noopener noreferrer">
          Read article
        </a>
      )}
    </article>
  );
}
