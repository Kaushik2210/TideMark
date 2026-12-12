import { hasExtent } from "./data";
import type { Row } from "./types";

export interface Caution { id: "disagree" | "haze" | "plants" | "radar-only" | "one-pass" | "mixed" | "zero"; title: string; text: string }

export interface Evidence {
  /** One sentence on which satellite produced the figure. */
  how: string;
  cautions: Caution[];
}

/** The sensors "disagree" when one reads at least half as much again as the other and the gap is at least 5 ha. */
const RATIO = 1.5;
const MIN_GAP_HA = 5;
/** The numbers behind the "two satellites disagree" warning, shared with the glossary so the two cannot drift apart. */
export const DISAGREE = { coverage: 0.98, gapHa: MIN_GAP_HA, ratio: RATIO } as const;

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
};
const passes = (n: number | null) => (n === null ? "radar" : `${n} radar ${n === 1 ? "pass" : "passes"}`);

export interface HeadlineWarning { short: string; sentence: string }

/** The warnings serious enough to travel with the figure wherever it is quoted on its own. */
export function headlineWarning(r: Row): HeadlineWarning | null {
  const found = monthEvidence(r).cautions;
  if (found.some((c) => c.id === "disagree")) {
    return {
      short: "the two satellites disagree",
      sentence: `Treat with caution: the two satellites disagree this month (camera ${r.optical_ha!.toFixed(1)} ha, radar ${r.radar_ha!.toFixed(1)} ha).`,
    };
  }
  if (r.source !== "radar" && found.some((c) => c.id === "haze")) {
    return { short: "hazy photo", sentence: "Treat with caution: haze or thin cloud affected this month's photo." };
  }
  return null;
}

/** What one month's figure rests on, and every reason in the data to be careful with it. */
export function monthEvidence(r: Row): Evidence {
  if (!hasExtent(r)) return { how: "No usable optical or radar scene this month, so there is no figure. That is not the same as a dry lake.", cautions: [] };
  const when = r.optical_date ? ` on ${day(r.optical_date)}` : "";
  const how =
    r.source === "optical" ? `The Sentinel-2 camera saw the lake${when}.`
    : r.source === "fused" ? `The Sentinel-2 camera saw ${Math.round((r.optical_coverage ?? 0) * 100)}% of the lake${when}; radar filled in the part hidden by cloud.`
    : `Cloud blocked the camera, so this comes from Sentinel-1 radar (${passes(r.radar_scenes)}).`;

  const cautions: Caution[] = [];
  const { optical_ha: o, radar_ha: s } = r;
  if (o !== null && s !== null && (r.optical_coverage ?? 0) >= DISAGREE.coverage && Math.abs(o - s) >= MIN_GAP_HA && Math.max(o, s) >= RATIO * Math.min(o, s)) {
    cautions.push({ id: "disagree", title: "The two satellites disagree", text: `The camera measured ${o.toFixed(1)} ha and radar ${s.toFixed(1)} ha. Treat the figure as uncertain by far more than its stated ± range.` });
  }
  if (r.haze) cautions.push({ id: "haze", title: "Haze or thin cloud", text: "The camera's view looks contaminated, so the water may be mapped wrongly." });
  if (r.floating_mat) cautions.push({ id: "plants", title: "Possible floating plants", text: "Part of the surface looks like floating material, which is not counted as open water. This flag is a candidate, not confirmed." });
  if (r.source === "radar") cautions.push({ id: "radar-only", title: "Radar only", text: "Radar defines water a little differently from the camera, so compare with camera months carefully." });
  if (r.source !== "optical" && r.radar_scenes === 1) cautions.push({ id: "one-pass", title: "A single radar pass", text: "With one pass, wind or noise on that day cannot be averaged out." });
  if (r.source === "fused") cautions.push({ id: "mixed", title: "Two sensors stitched together", text: "Each part of the lake uses a different definition of water." });
  if (r.area_ha === 0) cautions.push({ id: "zero", title: "No open water mapped", text: "The lake may be dry, or covered by plants that hide the water." });
  return { how, cautions };
}
