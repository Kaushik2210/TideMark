import type { Row } from "./types";

/** Optical counts as a full view at the same coverage the pipeline uses to label a month "optical". */
const FULL_VIEW = 0.98;
/** Fewer months than this is not enough to say one sensor reads higher. */
const MIN_FOR_LEAN = 10;
/** Share of months that must point the same way before a lean is claimed. */
const LEAN_SHARE = 0.65;

export interface Pair { month: string; optical: number; radar: number }

export interface Agreement {
  pairs: Pair[];
  /** Median of radar minus optical, in hectares (positive: radar reads higher). */
  medianDiff: number | null;
  /** Median size of the gap, whichever way it points. */
  medianGap: number | null;
  radarHigher: number;
  lean: "higher" | "lower" | "neither" | null;
}

const median = (v: number[]): number | null => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Compare the two sensors only in months where both measured the lake and optical saw all of it without haze. */
export function sensorAgreement(rows: Row[]): Agreement {
  const pairs: Pair[] = rows.flatMap((r) =>
    r.optical_ha !== null && r.radar_ha !== null && (r.optical_coverage ?? 0) >= FULL_VIEW && !r.haze
      ? [{ month: r.month, optical: r.optical_ha, radar: r.radar_ha }]
      : [],
  );
  const diffs = pairs.map((p) => p.radar - p.optical);
  const radarHigher = diffs.filter((d) => d > 0).length;
  const radarLower = diffs.filter((d) => d < 0).length;
  const lean =
    pairs.length < MIN_FOR_LEAN ? null
    : radarHigher / pairs.length >= LEAN_SHARE ? "higher"
    : radarLower / pairs.length >= LEAN_SHARE ? "lower"
    : "neither";
  return { pairs, medianDiff: median(diffs), medianGap: median(diffs.map(Math.abs)), radarHigher, lean };
}
