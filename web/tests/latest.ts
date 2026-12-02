// Expectations about "now" come from the published data, so a monthly refresh cannot break them.
import { readFileSync } from "node:fs";
import path from "node:path";
import { formatMonth, hasExtent } from "../src/lib/data";
import type { LakeIndex, Row } from "../src/lib/types";

const read = <T>(...p: string[]): T => JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", ...p), "utf-8")) as T;

export const lakes = read<LakeIndex[]>("lakes.json");
const lastRow = (id: string) => read<Row[]>("series", `${id}.json`).at(-1)!;
export const lastMonth = formatMonth(lastRow(lakes[0].id).month);
/** "9.0 ha" for the lake in the newest month, or the words the site uses when there is no scene. */
export const lastArea = (id: string) => {
  const r = lastRow(id);
  return hasExtent(r) ? `${r.area_ha.toFixed(1)} ha` : "no usable scene";
};
export const latestExtent = (id: string) => `${lakes.find((l) => l.id === id)!.latest_extent.area_ha.toFixed(1)} ha`;
export const largestNow = () => {
  const area = (id: string) => lastRow(id).area_ha ?? -1;
  return [...lakes].sort((a, b) => area(b.id) - area(a.id))[0].name.split(" ")[0];
};
