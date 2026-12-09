import { expect, test } from "@playwright/test";
import { biggestMove, lakeRecords, longestDryRun } from "../src/lib/records";
import type { Row } from "../src/lib/types";

const row = (month: string, area: number | null, over: Partial<Row> = {}): Row => ({
  month, source: area === null ? "none" : "optical", area_ha: area, unc_ha: 1, confidence: 1, optical_date: null, optical_coverage: 1,
  optical_ha: area, radar_ha: null, radar_scenes: null, ndci_median: null, fai_frac: null, floating_mat: null,
  foam_ha: null, haze: null, chl_high: null, rain_mm: null, ...over,
});

test.describe("records maths", () => {
  test("longest dry run counts only consecutive measured-zero months", () => {
    const rows = [row("2020-01", 5), row("2020-02", 0), row("2020-03", 0), row("2020-04", null), row("2020-05", 0), row("2020-06", 0), row("2020-07", 0)];
    expect(longestDryRun(rows)).toEqual({ start: 4, end: 6 });
    expect(longestDryRun([row("2020-01", 5)])).toBeNull();
    expect(longestDryRun([row("2020-01", 0)])).toEqual({ start: 0, end: 0 });
  });
  test("a change inside the uncertainty is never a record, and a gap month breaks the pair", () => {
    const rows = [row("2020-01", 10), row("2020-02", 11), row("2020-03", null), row("2020-04", 40), row("2020-05", 12)];
    expect(biggestMove(rows, "rise")).toBeNull(); // +1 is noise; the jump over the gap is not counted
    expect(biggestMove(rows, "drop")?.delta).toBe(-28);
  });
  test("a cross-sensor move is flagged", () => {
    const rows = [row("2020-01", 10), row("2020-02", 30, { source: "radar" })];
    const m = biggestMove(rows, "rise")!;
    expect(m.crossSensor).toBe(true);
    expect(lakeRecords(rows).find((r) => r.id === "rise")!.note).toContain("different sensors");
  });
  test("coverage says how many months were left out", () => {
    const recs = lakeRecords([row("2020-01", 5), row("2020-02", null), row("2020-03", 7)]);
    const cov = recs.find((r) => r.id === "coverage")!;
    expect(cov.value).toBe("2 of 3");
    expect(cov.note).toContain("1 month had");
  });
});

test("lake page: records are shown with sources and a link into that month", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("records");
  await expect(box.getByTestId("record")).not.toHaveCount(0);
  await expect(box).toContainText("Fullest month");
  await expect(box).toContainText("Months with a usable scene");
  await expect(box.getByRole("link", { name: "See every lake that month" }).first()).toHaveAttribute("href", /moment\/#\d{4}-\d{2}$/);
});
