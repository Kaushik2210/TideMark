"use client";

import { useState } from "react";

/** A citation in a labelled, selectable block with a copy button that says what happened. */
export function CopyBlock({ label, text }: { label: string; text: string }) {
  const [msg, setMsg] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg("Copied.");
    } catch {
      setMsg("Copy is blocked here; select the text and copy it.");
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{label}</h3>
        <button type="button" onClick={copy} className="tap rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">
          Copy {label}
        </button>
      </div>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto whitespace-pre-wrap rounded-md border border-border bg-surface p-3 text-sm">{text}</pre>
      <p role="status" className="text-sm text-muted">{msg}</p>
    </div>
  );
}
