import { longChange } from "./change";
import { formatMonth, hasExtent } from "./data";
import { headlineWarning } from "./evidence";
import { sameMonth } from "./sameMonth";
import { SOURCE_LABEL, type Row } from "./types";

const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const CHANGE: Record<string, string> = {
  less: "open water is clearly lower now",
  more: "open water is clearly higher now",
  similar: "open water is about the same",
  mixed: "there is no consistent change",
};

/**
 * A few plain sentences about one lake, built only from the analyses elsewhere on its page, each carrying its own caveat.
 * Meant to be read, or copied into a story, without the page around it.
 */
export function lakeSummary(name: string, rows: Row[]): string[] {
  const out: string[] = [];
  const latest = [...rows].reverse().find(hasExtent);
  if (!latest) return [`${name} has no usable scene in the record yet, so there is no figure.`];

  const sensor = SOURCE_LABEL[latest.source].replace(/ \(.*\)/, "").replace("Optical", "Sentinel-2 optical").replace("Radar", "Sentinel-1 radar");
  out.push(`${name} had ${latest.area_ha.toFixed(1)} ha of open water in ${formatMonth(latest.month)} (±${(latest.unc_ha ?? 0).toFixed(1)} ha, ${sensor}).`);
  const warning = headlineWarning(latest);
  if (warning) out.push(warning.sentence);

  const same = sameMonth(rows, latest.month);
  const others = same ? same.more + same.less + same.same : 0;
  if (same && others) {
    const cal = FULL[Number(latest.month.slice(5)) - 1];
    const noun = `other ${cal}${others === 1 ? "" : "s"}`;
    const all = [same.less, same.more, same.same].find((n) => n === others && others > 1);
    if (all !== undefined) {
      const how = same.less ? "clearly more water than" : same.more ? "clearly less water than" : "about the same water as";
      out.push(`That is ${how} all ${others} ${noun}.`);
    } else {
      const parts = [
        same.less ? `clearly more water than ${same.less}` : null,
        same.more ? `clearly less than ${same.more}` : null,
        same.same ? `about the same as ${same.same}` : null,
      ].filter(Boolean);
      out.push(`Of the ${others} ${noun}, it had ${parts.join(", ")}.`);
    }
  }

  const c = longChange(rows);
  if (!c) {
    out.push("The record is too short to compare two separate three-year periods.");
  } else if (c.verdict === "unknown") {
    out.push("Too few months were measured to compare the first and latest three years.");
  } else {
    const depends = c.verdict !== c.verdictWithoutFlagged;
    out.push(
      `A typical month had ${c.typicalEarly.toFixed(0)} ha in ${c.earlyYears} and ${c.typicalRecent.toFixed(0)} ha in ${c.recentYears}: ${depends ? "whether that is a real change depends on the months flagged as doubtful" : CHANGE[c.verdict]}.`,
    );
  }

  out.push("These are research estimates from Sentinel satellite data, not an official assessment, and they count open water only.");
  return out;
}
