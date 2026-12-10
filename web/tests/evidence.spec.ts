import { expect, test } from "@playwright/test";
import { monthEvidence } from "../src/lib/evidence";
import type { Row } from "../src/lib/types";

const row = (extra: Partial<Row> = {}): Row => ({
  month: "2020-03", source: "optical", area_ha: 30, unc_ha: 1, confidence: 1, optical_date: "2020-03-09", optical_coverage: 1,
  optical_ha: 30, radar_ha: 31, radar_scenes: 2, ndci_median: null, fai_frac: null, floating_mat: false,
  foam_ha: null, haze: false, chl_high: null, rain_mm: null, ...extra,
});
const ids = (r: Row) => monthEvidence(r).cautions.map((c) => c.id);

test.describe("month evidence", () => {
  test("a clean month where both sensors agree raises nothing", () => {
    expect(ids(row())).toEqual([]);
    expect(monthEvidence(row()).how).toContain("9 Mar 2020");
  });
  test("a large gap between the two sensors is flagged with both figures", () => {
    const c = monthEvidence(row({ area_ha: 4.2, optical_ha: 4.2, radar_ha: 21.7 })).cautions;
    expect(c.map((x) => x.id)).toEqual(["disagree"]);
    expect(c[0].text).toContain("4.2 ha");
    expect(c[0].text).toContain("21.7 ha");
  });
  test("a partial optical view is not called a disagreement", () => {
    expect(ids(row({ source: "fused", optical_coverage: 0.6, optical_ha: 5, radar_ha: 30 }))).not.toContain("disagree");
  });
  test("haze, floating plants and a single radar pass are each flagged", () => {
    expect(ids(row({ haze: true, floating_mat: true }))).toEqual(["haze", "plants"]);
    expect(ids(row({ source: "radar", optical_ha: null, optical_coverage: 0, radar_scenes: 1 }))).toEqual(["radar-only", "one-pass"]);
  });
  test("a measured zero is explained, and a month with no scene says so", () => {
    expect(ids(row({ area_ha: 0, optical_ha: 0, radar_ha: 0 }))).toEqual(["zero"]);
    const none = monthEvidence(row({ source: "none", area_ha: null, optical_ha: null, radar_ha: null }));
    expect(none.how).toContain("No usable");
    expect(none.cautions).toEqual([]);
  });
});

test("lake page: pick a month, see why to doubt it, then its photo with the counted water outlined", async ({ page }) => {
  const photos: string[] = [];
  page.on("request", (r) => { if (/\/data\/scenes\/[^/]+\.webp/.test(r.url())) photos.push(r.url()); });
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("evidence");
  await box.scrollIntoViewIfNeeded();
  await box.getByLabel("Month to check").selectOption("2016-05");
  await expect(box.getByTestId("evidence-cautions")).toContainText("disagree");
  expect(photos).toHaveLength(0); // nothing heavy until asked
  await box.getByRole("button", { name: "Show the satellite photo" }).click();
  await expect(box.getByRole("img", { name: /Satellite photo/ })).toBeVisible();
  await expect(box.getByTestId("evidence-outline")).toBeAttached();
  await box.getByRole("button", { name: "Earlier month" }).click();
  await expect(box.getByLabel("Month to check")).toHaveValue("2016-04");
});
