import { expect, test } from "@playwright/test";
import { sensorAgreement } from "../src/lib/agreement";
import type { Row } from "../src/lib/types";

const row = (month: string, optical: number | null, radar: number | null, extra: Partial<Row> = {}): Row => ({
  month, source: "optical", area_ha: optical, unc_ha: 1, confidence: 1, optical_date: null, optical_coverage: 1,
  optical_ha: optical, radar_ha: radar, radar_scenes: 2, ndci_median: null, fai_frac: null, floating_mat: null,
  foam_ha: null, haze: false, chl_high: null, rain_mm: null, ...extra,
});

test.describe("sensor agreement maths", () => {
  test("only months with both readings, a full optical view and no haze are compared", () => {
    const a = sensorAgreement([
      row("2020-01", 10, 12),
      row("2020-02", 10, null),
      row("2020-03", null, 12),
      row("2020-04", 10, 90, { optical_coverage: 0.7 }),
      row("2020-05", 10, 90, { haze: true }),
    ]);
    expect(a.pairs.map((p) => p.month)).toEqual(["2020-01"]);
  });
  test("medians keep the sign of the gap, and the typical gap ignores it", () => {
    const a = sensorAgreement([row("2020-01", 10, 13), row("2020-02", 10, 9), row("2020-03", 10, 15)]);
    expect(a.medianDiff).toBe(3);
    expect(a.medianGap).toBe(3);
    expect(a.radarHigher).toBe(2);
  });
  test("no comparable month gives no figures", () => {
    const a = sensorAgreement([row("2020-01", 10, null)]);
    expect(a.pairs).toHaveLength(0);
    expect(a.medianGap).toBeNull();
    expect(a.lean).toBeNull();
  });
  test("a lean is only claimed when most months point the same way", () => {
    const many = (radar: number[]) => sensorAgreement(radar.map((r, i) => row(`2020-${String(i + 1).padStart(2, "0")}`, 10, r)));
    expect(many([12, 12, 12, 12, 12, 12, 12, 12, 8, 8]).lean).toBe("higher");
    expect(many([8, 8, 8, 8, 8, 8, 8, 8, 12, 12]).lean).toBe("lower");
    expect(many([12, 12, 12, 12, 12, 8, 8, 8, 8, 8]).lean).toBe("neither");
    expect(many([12, 12, 12]).lean).toBeNull(); // too few months to say
  });
});

for (const id of ["bellandur", "ulsoor", "varthur"]) {
  test(`${id}: the page compares the two satellites, with a table behind the chart`, async ({ page }) => {
    await page.goto(`/lakes/${id}/`);
    const box = page.getByTestId("agreement");
    await box.scrollIntoViewIfNeeded();
    await expect(box.getByTestId("agreement-summary")).toContainText("typically differ by");
    expect(await box.getByTestId("agreement-dot").count()).toBeGreaterThan(30);
    await box.getByText("View the months").click();
    await expect(box.getByRole("table")).toBeVisible();
  });
}
