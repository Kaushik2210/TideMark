import { hasExtent } from "./data";
import { headlineWarning } from "./evidence";
import type { Row } from "./types";

const WINDOW = 36;
/** A calendar month counts as changed only if it moved by at least a tenth of its earlier level. */
const MARGIN = 0.1;
/** Share of calendar months that must agree before an overall answer is given. */
const AGREE = 0.75;
/** Fewer comparable calendar months than this is too thin to answer. */
const MIN_MONTHS = 9;

export type Verdict = "less" | "more" | "similar" | "mixed" | "unknown";

export interface MonthChange {
  /** 1 to 12. */
  month: number;
  early: number | null;
  recent: number | null;
}

export interface LongChange {
  earlyYears: string;
  recentYears: string;
  months: MonthChange[];
  verdict: Verdict;
  verdictWithoutFlagged: Verdict;
  /** Typical (median) calendar month in each window, over the months present in both. */
  typicalEarly: number;
  typicalRecent: number;
  /** Average yearly regional rainfall in each window, mm. */
  rainEarly: number | null;
  rainRecent: number | null;
}

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const byMonth = (early: Row[], recent: Row[], keep: (r: Row) => boolean): MonthChange[] =>
  Array.from({ length: 12 }, (_, i) => {
    const typical = (rows: Row[]) => {
      const v = rows.filter((r) => Number(r.month.slice(5)) === i + 1).filter(hasExtent).filter(keep).map((r) => r.area_ha!);
      return v.length ? median(v) : null;
    };
    return { month: i + 1, early: typical(early), recent: typical(recent) };
  });

const comparable = (months: MonthChange[]) => months.filter((m): m is { month: number; early: number; recent: number } => m.early !== null && m.recent !== null);

function judge(months: MonthChange[]): Verdict {
  const both = comparable(months);
  if (both.length < MIN_MONTHS) return "unknown";
  const less = both.filter((m) => m.recent < m.early * (1 - MARGIN)).length;
  const more = both.filter((m) => m.recent > m.early * (1 + MARGIN)).length;
  const need = AGREE * both.length;
  if (less >= need) return "less";
  if (more >= need) return "more";
  if (both.length - less - more >= need) return "similar";
  return "mixed";
}

const yearlyRain = (rows: Row[]) => {
  const v = rows.map((r) => r.rain_mm).filter((x): x is number => x !== null);
  return v.length === rows.length ? (v.reduce((a, b) => a + b, 0) / rows.length) * 12 : null;
};

const span = (rows: Row[]) => `${rows[0].month.slice(0, 4)}–${rows[rows.length - 1].month.slice(0, 4)}`;

/**
 * The first three years of the record against the latest 36 months, one calendar month at a time so the seasons cancel
 * out. Done twice, with and without the months the data gives reason to doubt, to show whether the answer depends on them.
 */
export function longChange(rows: Row[]): LongChange | null {
  if (rows.length < 2 * WINDOW) return null;
  const early = rows.slice(0, WINDOW);
  const recent = rows.slice(-WINDOW);
  const months = byMonth(early, recent, () => true);
  const both = comparable(months);
  if (both.length < MIN_MONTHS) return null;
  return {
    earlyYears: span(early),
    recentYears: span(recent),
    months,
    verdict: judge(months),
    verdictWithoutFlagged: judge(byMonth(early, recent, (r) => !headlineWarning(r))),
    typicalEarly: median(both.map((m) => m.early)),
    typicalRecent: median(both.map((m) => m.recent)),
    rainEarly: yearlyRain(early),
    rainRecent: yearlyRain(recent),
  };
}
