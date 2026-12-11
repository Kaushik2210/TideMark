"use client";

import { useState } from "react";
import { formatMonth, hasExtent } from "@/lib/data";
import { sameMonth } from "@/lib/sameMonth";
import type { Row } from "@/lib/types";

const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const VERDICT = { this: "the month you picked", more: "clearly more water", less: "clearly less water", same: "too close to tell" } as const;

/** Is that a lot of water for the time of year? One month against the same calendar month in every other year. */
export function SameMonth({ rows, name }: { rows: Row[]; name: string }) {
  const measured = rows.filter(hasExtent);
  const [month, setMonth] = useState(measured[measured.length - 1]?.month ?? "");
  const result = sameMonth(rows, month);
  if (!result) return <p className="text-sm" data-testid="same-month">No month has a usable scene yet, so there is nothing to compare.</p>;

  const cal = month.slice(5);
  const calName = FULL[Number(cal) - 1];
  const yearsFor = (c: string) => measured.filter((r) => r.month.slice(5) === c).map((r) => r.month.slice(0, 4));
  const pickCalendar = (c: string) => {
    const years = yearsFor(c);
    const keep = month.slice(0, 4);
    if (years.length) setMonth(`${years.includes(keep) ? keep : years[years.length - 1]}-${c}`);
  };
  const others = result.more + result.less + result.same;
  const chosen = result.entries.find((e) => e.verdict === "this")!;
  const top = Math.max(1, ...result.entries.map((e) => e.area));
  const than = (n: number) => (n === others && n > 1 ? `all ${n}` : `${n}`);
  const parts = [
    result.less ? `clearly more water than ${than(result.less)}` : null,
    result.more ? `clearly less water than ${than(result.more)}` : null,
    result.same ? `an amount too close to tell apart from ${than(result.same)}` : null,
  ].filter(Boolean);
  const summary = others
    ? `${formatMonth(month)}: ${chosen.area.toFixed(1)} ha. Against ${others} other ${calName}${others === 1 ? "" : "s"}, it had ${parts.join(", ")}.`
    : `${formatMonth(month)}: ${chosen.area.toFixed(1)} ha. No other ${calName} has a usable scene to compare with.`;
  const select = "tap rounded-md border border-border bg-surface px-3 text-base";

  return (
    <div className="space-y-4" data-testid="same-month">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="sm-cal" className="block text-sm text-muted">Calendar month</label>
          <select id="sm-cal" value={cal} onChange={(e) => pickCalendar(e.target.value)} className={select}>
            {FULL.map((label, i) => {
              const v = String(i + 1).padStart(2, "0");
              return <option key={v} value={v} disabled={!yearsFor(v).length}>{label}</option>;
            })}
          </select>
        </div>
        <div>
          <label htmlFor="sm-year" className="block text-sm text-muted">Year</label>
          <select id="sm-year" value={month.slice(0, 4)} onChange={(e) => setMonth(`${e.target.value}-${cal}`)} className={select}>
            {yearsFor(cal).map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <p className="max-w-2xl font-medium" aria-live="polite" data-testid="same-month-summary">{summary}</p>
      <ol className="max-w-2xl space-y-1.5" aria-label={`${calName} in each year for ${name}, fullest first`}>
        {result.entries.map((e) => {
          const isThis = e.verdict === "this";
          return (
            <li key={e.month} data-testid="same-month-row" aria-current={isThis ? "true" : undefined} className="num grid grid-cols-[3rem_1fr] items-center gap-x-3 text-sm">
              <span className={isThis ? "font-bold" : ""}>{e.month.slice(0, 4)}</span>
              <span className="flex flex-wrap items-center gap-x-2">
                <span aria-hidden="true" className="relative block h-3 w-full">
                  <span className="absolute inset-y-0 left-0 rounded-sm" style={{ width: `${Math.max(1, (e.area / top) * 100)}%`, background: isThis ? "var(--accent)" : "var(--optical)", opacity: e.verdict === "same" ? 0.5 : 1 }} />
                </span>
                <span className={isThis ? "font-bold" : ""}>{e.area.toFixed(1)} ha ±{e.unc.toFixed(1)}</span>
                <span className="text-muted">{VERDICT[e.verdict]}{e.crossSensor ? ", different sensor" : ""}</span>
                {e.doubt ? <span className="font-semibold">Caution: {e.doubt}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="max-w-2xl text-xs text-muted">
        &quot;Clearly&quot; means the gap is bigger than the two months&apos; combined measurement uncertainty. Where the sensor differs, part of a gap
        may come from how radar and optical define water.
        {result.missing.length ? ` No usable scene for ${calName} ${result.missing.join(", ")}, so ${result.missing.length === 1 ? "that year is" : "those years are"} left out.` : ""}
      </p>
    </div>
  );
}
