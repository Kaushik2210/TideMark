import type { Row, Source } from "./types";

export interface YearCoverage {
  year: number;
  /** January to December; null where the record has not started or has ended. */
  cells: (Source | null)[];
}

export interface Coverage {
  total: number;
  counts: Record<Source, number>;
  years: YearCoverage[];
}

/** How each month of a lake's record was measured, so a reader can see how much of it rests on radar or on nothing. */
export function sourceCoverage(rows: Row[]): Coverage {
  const counts: Record<Source, number> = { optical: 0, fused: 0, radar: 0, none: 0 };
  const byYear = new Map<number, (Source | null)[]>();
  for (const r of rows) {
    counts[r.source] += 1;
    const y = Number(r.month.slice(0, 4));
    const cells = byYear.get(y) ?? Array<Source | null>(12).fill(null);
    cells[Number(r.month.slice(5)) - 1] = r.source;
    byYear.set(y, cells);
  }
  const years = [...byYear.entries()].sort((a, b) => a[0] - b[0]).map(([year, cells]) => ({ year, cells }));
  return { total: rows.length, counts, years };
}
