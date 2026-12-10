import { expect, test } from "@playwright/test";
import { sameMonth } from "../src/lib/sameMonth";
import type { Row } from "../src/lib/types";
import { lastMonth } from "./latest";

const row = (month: string, area: number | null, unc = 1, source: Row["source"] = "optical"): Row => ({
  month, source: area === null ? "none" : source, area_ha: area, unc_ha: area === null ? null : unc, confidence: 1, optical_date: null,
  optical_coverage: 1, optical_ha: area, radar_ha: null, radar_scenes: null, ndci_median: null, fai_frac: null,
  floating_mat: null, foam_ha: null, haze: null, chl_high: null, rain_mm: null,
});

test.describe("same month maths", () => {
  const rows = [row("2020-03", 30), row("2020-04", 99), row("2021-03", 10), row("2022-03", 21, 1, "radar"), row("2023-03", null), row("2024-03", 20)];

  test("compares only the same calendar month, fullest first", () => {
    const c = sameMonth(rows, "2024-03")!;
    expect(c.entries.map((e) => e.month)).toEqual(["2020-03", "2022-03", "2024-03", "2021-03"]);
  });
  test("a difference inside the combined uncertainty is not called more or less", () => {
    const c = sameMonth(rows, "2024-03")!;
    expect(c.entries.map((e) => e.verdict)).toEqual(["more", "same", "this", "less"]);
    expect([c.more, c.less, c.same]).toEqual([1, 1, 1]);
  });
  test("years with no usable scene are named, not counted as dry", () => {
    expect(sameMonth(rows, "2024-03")!.missing).toEqual(["2023"]);
  });
  test("a different sensor is marked", () => {
    expect(sameMonth(rows, "2024-03")!.entries.find((e) => e.month === "2022-03")!.crossSensor).toBe(true);
  });
  test("a month with no usable scene cannot be compared", () => {
    expect(sameMonth(rows, "2023-03")).toBeNull();
  });
});

test("lake page: the latest month is ranked against the same month in other years, and others can be picked", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("same-month");
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByTestId("same-month-summary")).toContainText(lastMonth);
  expect(await box.getByTestId("same-month-row").count()).toBeGreaterThanOrEqual(5);
  await box.getByLabel("Calendar month").selectOption({ label: "June" });
  await box.getByLabel("Year", { exact: true }).selectOption("2022");
  await expect(box.getByTestId("same-month-summary")).toContainText("Jun 2022");
  await expect(box.locator('[aria-current="true"]')).toContainText("2022");
});
