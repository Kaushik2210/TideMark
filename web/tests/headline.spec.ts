import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { hasExtent } from "../src/lib/data";
import { headlineWarning } from "../src/lib/evidence";
import type { Row } from "../src/lib/types";
import { lakes } from "./latest";

const row = (extra: Partial<Row> = {}): Row => ({
  month: "2020-03", source: "optical", area_ha: 30, unc_ha: 1, confidence: 1, optical_date: "2020-03-09", optical_coverage: 1,
  optical_ha: 30, radar_ha: 31, radar_scenes: 2, ndci_median: null, fai_frac: null, floating_mat: false,
  foam_ha: null, haze: false, chl_high: null, rain_mm: null, ...extra,
});

test.describe("headline warning", () => {
  test("an ordinary month carries none", () => {
    expect(headlineWarning(row())).toBeNull();
  });
  test("disagreeing satellites are named with both readings", () => {
    const w = headlineWarning(row({ area_ha: 4.2, optical_ha: 4.2, radar_ha: 21.7 }))!;
    expect(w.short).toBe("the two satellites disagree");
    expect(w.sentence).toContain("camera 4.2 ha, radar 21.7 ha");
  });
  test("haze is warned about only when the figure uses the camera", () => {
    expect(headlineWarning(row({ haze: true }))!.short).toBe("hazy photo");
    expect(headlineWarning(row({ haze: true, source: "radar", optical_ha: null, optical_coverage: 0 }))).toBeNull();
  });
});

const latestRow = (id: string) =>
  (JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", "series", `${id}.json`), "utf-8")) as Row[]).filter(hasExtent).at(-1)!;

// Which lakes carry a warning changes with the data, so each page is checked against its own latest month.
for (const { id } of lakes) {
  test(`${id}: the headline figure carries a warning exactly when its month has one`, async ({ page }) => {
    const w = headlineWarning(latestRow(id));
    await page.goto(`/lakes/${id}/`);
    if (w) await expect(page.getByTestId("latest-warning")).toContainText(w.short);
    else await expect(page.getByTestId("latest-warning")).toHaveCount(0);
    await page.goto(`/embed/${id}/`);
    if (w) await expect(page.getByTestId("latest-warning")).toContainText(w.sentence);
    else await expect(page.getByTestId("latest-warning")).toHaveCount(0);
  });
}

for (const { id } of lakes) {
  test(`${id}: the downloaded report card draws the warning exactly when there is one`, async ({ page }) => {
    // The card is a canvas, so record every string drawn on it.
    await page.addInitScript(() => {
      const w = window as unknown as { drawn: string[] };
      w.drawn = [];
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        w.drawn.push(String(args[0]));
        return original.apply(this, args);
      };
    });
    await page.goto(`/lakes/${id}/`);
    const download = page.waitForEvent("download");
    await page.getByTestId("report-card").click();
    await download;
    const text = (await page.evaluate(() => (window as unknown as { drawn: string[] }).drawn)).join(" ");
    const w = headlineWarning(latestRow(id));
    if (w) expect(text).toContain(w.sentence); // wrapped lines rejoin into the sentence
    else expect(text).not.toContain("Treat with caution");
  });
}
