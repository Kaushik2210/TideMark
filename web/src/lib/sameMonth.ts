import { hasExtent } from "./data";
import { headlineWarning } from "./evidence";
import type { Row } from "./types";

export interface Entry {
  month: string;
  area: number;
  unc: number;
  /** How this year's water compares with the chosen month's: "same" means within the combined uncertainty. */
  verdict: "this" | "more" | "less" | "same";
  crossSensor: boolean;
  /** Short reason to doubt this year's figure, if the data gives one. */
  doubt: string | null;
}

export interface SameMonth {
  /** The chosen month and every other year's same calendar month, fullest first. */
  entries: Entry[];
  more: number;
  less: number;
  same: number;
  /** Years whose copy of this month has no usable scene. */
  missing: string[];
}

/** Set one month beside the same calendar month in every other year. Null if the chosen month was not measured. */
export function sameMonth(rows: Row[], month: string): SameMonth | null {
  const chosen = rows.find((r) => r.month === month);
  if (!chosen || !hasExtent(chosen)) return null;
  const peers = rows.filter((r) => r.month.slice(5) === month.slice(5));
  const entries: Entry[] = peers.filter(hasExtent).map((r) => {
    const d = r.area_ha - chosen.area_ha;
    const u = Math.hypot(r.unc_ha ?? 0, chosen.unc_ha ?? 0);
    return {
      month: r.month,
      area: r.area_ha,
      unc: r.unc_ha ?? 0,
      verdict: r.month === month ? "this" : Math.abs(d) <= u ? "same" : d > 0 ? "more" : "less",
      crossSensor: r.source !== chosen.source,
      doubt: headlineWarning(r)?.short ?? null,
    };
  });
  entries.sort((a, b) => b.area - a.area);
  const count = (v: Entry["verdict"]) => entries.filter((e) => e.verdict === v).length;
  return {
    entries,
    more: count("more"),
    less: count("less"),
    same: count("same"),
    missing: peers.filter((r) => !hasExtent(r)).map((r) => r.month.slice(0, 4)),
  };
}
