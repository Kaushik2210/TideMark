import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sourceCoverage } from "../src/lib/coverage";
import type { Row, Source } from "../src/lib/types";
import { lakes } from "./latest";

const row = (month: string, source: Source): Row => ({
  month, source, area_ha: source === "none" ? null : 10, unc_ha: source === "none" ? null : 1, confidence: 1, optical_date: null,
  optical_coverage: 1, optical_ha: null, radar_ha: null, radar_scenes: null, ndci_median: null, fai_frac: null,
  floating_mat: null, foam_ha: null, haze: false, chl_high: null, rain_mm: 1,
});

test.describe("source coverage maths", () => {
  test("counts each kind of month and groups the months by year", () => {
    const c = sourceCoverage([row("2020-11", "optical"), row("2020-12", "radar"), row("2021-01", "fused"), row("2021-02", "none")]);
    expect(c.total).toBe(4);
    expect(c.counts).toEqual({ optical: 1, fused: 1, radar: 1, none: 1 });
    expect(c.years.map((y) => y.year)).toEqual([2020, 2021]);
    expect(c.years[0].cells[10]).toBe("optical");
    expect(c.years[0].cells[11]).toBe("radar");
    expect(c.years[0].cells[0]).toBeNull(); // before the record starts is not "no data"
  });
});

for (const { id } of lakes) {
  test(`${id}: the strip accounts for every month and agrees with the data`, async ({ page }) => {
    const rows = JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", "series", `${id}.json`), "utf-8")) as Row[];
    const c = sourceCoverage(rows);
    await page.goto(`/lakes/${id}/`);
    const box = page.getByTestId("coverage");
    await box.scrollIntoViewIfNeeded();
    await expect(box.getByTestId("coverage-cell")).toHaveCount(rows.length);
    await expect(box.getByTestId("coverage-summary")).toContainText(`${c.total} months`);
    await expect(box.getByTestId("coverage-summary")).toContainText(`${c.counts.optical} from Sentinel-2 photos`);
    await box.getByText("View the numbers").click();
    await expect(box.getByRole("table")).toBeVisible();
  });
}
