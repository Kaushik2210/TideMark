"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const href = () => window.location.href;

/** Opens the browser's print dialog (which also offers "Save as PDF"). The print-only note carries the page address and the caveat. */
export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  const url = useSyncExternalStore(subscribe, href, () => "");
  return (
    <>
      <button type="button" className="chip chip-square print-hide" onClick={() => window.print()}>{label}</button>
      <p className="print-only text-sm" data-testid="print-note">
        Printed from {url}. Estimates from Sentinel satellite data, a research project and not an official assessment. Open water only.
      </p>
    </>
  );
}
