import { expect, test } from "@playwright/test";
import { yearSummaries } from "../src/lib/years";
import type { Row } from "../src/lib/types";

const row = (month: string, area: number | null): Row => ({
  month, source: area === null ? "none" : "optical", area_ha: area, unc_ha: 1, confidence: 1, optical_date: null, optical_coverage: 1,
  optical_ha: area, radar_ha: null, radar_scenes: null, ndci_median: null, fai_frac: null, floating_mat: null,
  foam_ha: null, haze: null, chl_high: null, rain_mm: null,
});

test.describe("year maths", () => {
  test("gaps are left out of the mean, never counted as zero", () => {
    const s = yearSummaries([row("2020-01", 10), row("2020-02", null), row("2020-03", 20)])[0];
    expect(s.mean).toBe(15);
    expect(s.measured).toBe(2);
    expect(s.inRecord).toBe(3);
    expect(s.peak).toEqual({ month: "2020-03", area: 20 });
    expect(s.low).toEqual({ month: "2020-01", area: 10 });
  });
  test("a measured zero does count, and a year with few months is partial", () => {
    const s = yearSummaries([row("2021-01", 0), row("2021-02", 10)])[0];
    expect(s.mean).toBe(5);
    expect(s.partial).toBe(true);
  });
  test("a year with no usable scene has no figures", () => {
    const s = yearSummaries([row("2022-01", null)])[0];
    expect(s.mean).toBeNull();
    expect(s.peak).toBeNull();
  });
});

test("lake page: year-by-year ledger lists every year and marks partial ones", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("ledger");
  await box.scrollIntoViewIfNeeded();
  expect(await box.getByTestId("ledger-row").count()).toBeGreaterThanOrEqual(10);
  await expect(box.getByTestId("ledger-row").first()).toContainText("2016");
  await expect(box.getByText("partial").first()).toBeVisible(); // 2016 starts mid-year in the record
});
