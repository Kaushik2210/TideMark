import { hasExtent } from "./data";
import type { Row } from "./types";

export interface Freshness {
  /** Newest month in which every lake has a usable scene. Null if there are no lakes. */
  allThrough: string | null;
  /** Lakes whose newest usable month is older than the newest month anywhere. */
  behind: { id: string; month: string | null }[];
}

const newest = (rows: Row[]): string | null => rows.filter(hasExtent).reduce<string | null>((m, r) => (m === null || r.month > m ? r.month : m), null);

/** How current the data is, never rounded up: the headline month is the newest one *all* lakes have. */
export function freshness(series: Record<string, Row[]>): Freshness {
  const per = Object.entries(series).map(([id, rows]) => ({ id, month: newest(rows) }));
  if (!per.length) return { allThrough: null, behind: [] };
  const months = per.map((p) => p.month).filter((m): m is string => m !== null);
  const any = months.length ? months.reduce((a, b) => (b > a ? b : a)) : null;
  const all = per.every((p) => p.month !== null) ? months.reduce((a, b) => (b < a ? b : a)) : null;
  return { allThrough: all, behind: per.filter((p) => p.month !== any) };
}
