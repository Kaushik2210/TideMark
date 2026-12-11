import { formatMonth, hasExtent } from "./data";
import { headlineWarning } from "./evidence";
import type { Row } from "./types";

export interface LakeRecord {
  id: string;
  title: string;
  /** Headline figure, already formatted. */
  value: string;
  /** One honest sentence about what it is and what it is not. */
  note: string;
  /** Month to open on the "your month" page, if the record is a single month. */
  month?: string;
}

export interface Span { start: number; end: number }

/** Longest run of consecutive months all measured at 0 ha (a month with no usable scene ends the run). */
export function longestDryRun(rows: Row[]): Span | null {
  let best: Span | null = null;
  let start = -1;
  rows.forEach((r, i) => {
    const dry = hasExtent(r) && r.area_ha === 0;
    if (dry && start < 0) start = i;
    if ((!dry || i === rows.length - 1) && start >= 0) {
      const end = dry ? i : i - 1;
      if (!best || end - start > best.end - best.start) best = { start, end };
      start = -1;
    }
  });
  return best;
}

interface Move { from: Row; to: Row; delta: number; crossSensor: boolean }

/**
 * Largest month-to-month change between two consecutive months that both have a usable scene, counted only when it is
 * bigger than the two months' combined uncertainty (so measurement noise is never a "record").
 */
export function biggestMove(rows: Row[], dir: "rise" | "drop"): Move | null {
  let best: Move | null = null;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    if (!hasExtent(a) || !hasExtent(b)) continue;
    const delta = b.area_ha - a.area_ha;
    const u = Math.hypot(a.unc_ha ?? 0, b.unc_ha ?? 0);
    if (Math.abs(delta) <= u) continue;
    if (dir === "rise" ? delta <= 0 : delta >= 0) continue;
    if (!best || Math.abs(delta) > Math.abs(best.delta)) best = { from: a, to: b, delta, crossSensor: a.source !== b.source };
  }
  return best;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A sentence for a record that rests on a month the data gives reason to doubt. */
const doubt = (...months: Row[]) =>
  months
    .flatMap((r) => {
      const w = headlineWarning(r);
      return w ? [` Caution for ${formatMonth(r.month)}: ${w.short}.`] : [];
    })
    .join("");

/** A few plain, checkable records for one lake, each saying what it rests on. */
export function lakeRecords(rows: Row[]): LakeRecord[] {
  const have = rows.filter(hasExtent);
  const out: LakeRecord[] = [];
  if (have.length) {
    const top = have.reduce((p, r) => (r.area_ha > p.area_ha ? r : p));
    const sensor = top.source === "radar" ? "Sentinel-1 radar, which defines water slightly differently from optical" : top.source === "fused" ? "optical and radar combined" : "Sentinel-2 optical";
    out.push({
      id: "fullest",
      title: "Fullest month",
      value: `${top.area_ha.toFixed(1)} ha`,
      note: `${formatMonth(top.month)}, from ${sensor} imagery. Open water only.${doubt(top)}`,
      month: top.month,
    });
  }
  const dry = longestDryRun(rows);
  if (dry) {
    const n = dry.end - dry.start + 1;
    out.push({
      id: "dry",
      title: "Longest dry run",
      value: plural(n, "month", "months"),
      note: `${formatMonth(rows[dry.start].month)}${n > 1 ? ` to ${formatMonth(rows[dry.end].month)}` : ""}: no open water mapped. A month with no usable scene ends a run, so the real dry spell may be longer.`,
      month: rows[dry.start].month,
    });
  }
  for (const dir of ["rise", "drop"] as const) {
    const m = biggestMove(rows, dir);
    if (m) {
      out.push({
        id: dir,
        title: dir === "rise" ? "Biggest jump up" : "Biggest drop",
        value: `${dir === "rise" ? "+" : "−"}${Math.abs(m.delta).toFixed(1)} ha`,
        note: `${formatMonth(m.from.month)} to ${formatMonth(m.to.month)}, larger than the combined measurement uncertainty.${m.crossSensor ? " The two months used different sensors, so part of this may be the sensors' definitions of water." : ""}${doubt(m.from, m.to)}`,
        month: m.to.month,
      });
    }
  }
  const left = rows.length - have.length;
  out.push({
    id: "coverage",
    title: "Months with a usable scene",
    value: `${have.length} of ${rows.length}`,
    note: left
      ? `${plural(left, "month", "months")} had no usable scene and ${left === 1 ? "is" : "are"} left out of every figure here.`
      : "Every month in the record has a usable scene.",
  });
  return out;
}
