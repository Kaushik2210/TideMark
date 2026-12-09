import { expect, test } from "@playwright/test";
import { freshness } from "../src/lib/freshness";
import type { Row } from "../src/lib/types";
import { lastMonth } from "./latest";

const row = (month: string, area: number | null): Row => ({
  month, source: area === null ? "none" : "optical", area_ha: area, unc_ha: 1, confidence: 1, optical_date: null, optical_coverage: 1,
  optical_ha: area, radar_ha: null, radar_scenes: null, ndci_median: null, fai_frac: null, floating_mat: null,
  foam_ha: null, haze: null, chl_high: null, rain_mm: null,
});

test.describe("freshness maths", () => {
  test("headline is the newest month every lake has, and laggards are named", () => {
    const f = freshness({ a: [row("2026-10", 5), row("2026-11", 6)], b: [row("2026-10", 5), row("2026-11", null)] });
    expect(f.allThrough).toBe("2026-10");
    expect(f.behind).toEqual([{ id: "b", month: "2026-10" }]);
  });
  test("a lake with no usable scene at all means nothing is complete", () => {
    const f = freshness({ a: [row("2026-10", 5)], b: [row("2026-10", null)] });
    expect(f.allThrough).toBeNull();
    expect(f.behind[0].id).toBe("b");
  });
  test("no lakes", () => expect(freshness({})).toEqual({ allThrough: null, behind: [] }));
});

test("footer states how current the data is", async ({ page }) => {
  await page.goto("/data/");
  await expect(page.getByTestId("freshness")).toContainText(/Data complete through [A-Z][a-z]{2} \d{4}/);
  await expect(page.getByTestId("freshness")).toContainText(lastMonth); // matches the newest month in the data
});
