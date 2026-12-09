import { hasExtent } from "./data";
import type { Row } from "./types";

export interface YearSummary {
  year: string;
  /** Months in the calendar year that exist in the record (the current year is usually incomplete). */
  inRecord: number;
  /** Months with a usable scene. */
  measured: number;
  mean: number | null;
  peak: { month: string; area: number } | null;
  low: { month: string; area: number } | null;
  /** True when fewer than 9 months are measured, so the average may lean on the wet or the dry half of the year. */
  partial: boolean;
}

export const PARTIAL_BELOW = 9;

/** One summary per calendar year, oldest first. Gaps are left out of the average, never counted as zero. */
export function yearSummaries(rows: Row[]): YearSummary[] {
  const years = Array.from(new Set(rows.map((r) => r.month.slice(0, 4)))).sort();
  return years.map((year) => {
    const inYear = rows.filter((r) => r.month.startsWith(year));
    const have = inYear.filter(hasExtent);
    const mean = have.length ? have.reduce((s, r) => s + r.area_ha, 0) / have.length : null;
    const peak = have.length ? have.reduce((p, r) => (r.area_ha > p.area_ha ? r : p)) : null;
    const low = have.length ? have.reduce((p, r) => (r.area_ha < p.area_ha ? r : p)) : null;
    return {
      year,
      inRecord: inYear.length,
      measured: have.length,
      mean,
      peak: peak ? { month: peak.month, area: peak.area_ha } : null,
      low: low ? { month: low.month, area: low.area_ha } : null,
      partial: have.length < PARTIAL_BELOW,
    };
  });
}
