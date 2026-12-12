import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { lakeSummary } from "../src/lib/summary";
import type { Row } from "../src/lib/types";
import { lakes } from "./latest";

const row = (month: string, area: number | null, extra: Partial<Row> = {}): Row => ({
  month, source: area === null ? "none" : "optical", area_ha: area, unc_ha: area === null ? null : 1, confidence: 1, optical_date: null,
  optical_coverage: 1, optical_ha: area, radar_ha: area, radar_scenes: 2, ndci_median: null, fai_frac: null,
  floating_mat: false, foam_ha: null, haze: false, chl_high: null, rain_mm: 50, ...extra,
});
const years = (from: number, to: number, f: (y: number, m: number) => number | null, extra?: (y: number, m: number) => Partial<Row>) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).flatMap((y) =>
    Array.from({ length: 12 }, (_, i) => row(`${y}-${String(i + 1).padStart(2, "0")}`, f(y, i + 1), extra?.(y, i + 1))));

test.describe("lake summary", () => {
  test("states the latest figure with its sensor and uncertainty, and ends with the caveat", () => {
    const s = lakeSummary("Testlake", years(2016, 2022, (y) => (y < 2020 ? 100 : 50)));
    expect(s[0]).toBe("Testlake had 50.0 ha of open water in Dec 2022 (±1.0 ha, Sentinel-2 optical).");
    expect(s.at(-1)).toContain("research estimate");
  });
  test("a doubtful latest month brings its warning into the first sentences", () => {
    const rows = years(2016, 2022, () => 50, (y, m) => (y === 2022 && m === 12 ? { optical_ha: 4, area_ha: 4, radar_ha: 30 } : {}));
    expect(lakeSummary("Testlake", rows).join(" ")).toContain("Treat with caution");
  });
  test("compares the latest month with the same month in other years", () => {
    const text = lakeSummary("Testlake", years(2016, 2022, (y) => (y < 2022 ? 100 : 50))).join(" ");
    expect(text).toContain("clearly less water than all 6 other Decembers");
  });
  test("a mixed result reads as a sentence, not a list of counts", () => {
    const rows = years(2016, 2022, (y) => (y === 2022 ? 50 : y < 2019 ? 100 : 50));
    expect(lakeSummary("Testlake", rows).join(" ")).toContain("Of the 6 other Decembers, it had clearly less than 3, about the same as 3.");
  });
  test("says plainly when the record is too short for a long comparison", () => {
    expect(lakeSummary("Testlake", years(2020, 2021, () => 10)).join(" ")).toContain("too short");
  });
  test("a lake with no usable scene is not given a figure", () => {
    expect(lakeSummary("Testlake", years(2020, 2021, () => null))[0]).toContain("no usable scene");
  });
});

for (const { id, name } of lakes) {
  test(`${id}: the page shows the summary and the copy block matches it`, async ({ page }) => {
    const rows = JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", "series", `${id}.json`), "utf-8")) as Row[];
    const expected = lakeSummary(name.replace(" (Halasuru Kere)", ""), rows);
    await page.goto(`/lakes/${id}/`);
    const box = page.getByTestId("summary");
    await expect(box.getByRole("listitem")).toHaveCount(expected.length);
    await expect(box.getByRole("listitem").first()).toHaveText(expected[0]);
    await expect(box.getByLabel("Summary to copy")).toHaveText(expected.join(" "));
  });
}
