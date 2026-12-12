import { expect, test } from "@playwright/test";
import { longChange } from "../src/lib/change";
import type { Row } from "../src/lib/types";

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));

/** Seven years of months; `area` and `hazy` decide each one. */
const record = (area: (year: number, month: number) => number | null, hazy: (year: number, month: number) => boolean = () => false): Row[] =>
  [2016, 2017, 2018, 2019, 2020, 2021, 2022].flatMap((y) =>
    MONTHS.map((mm): Row => {
      const a = area(y, Number(mm));
      return {
        month: `${y}-${mm}`, source: a === null ? "none" : "optical", area_ha: a, unc_ha: 1, confidence: 1, optical_date: null,
        optical_coverage: 1, optical_ha: a, radar_ha: null, radar_scenes: null, ndci_median: null, fai_frac: null,
        floating_mat: null, foam_ha: null, haze: hazy(y, Number(mm)), chl_high: null, rain_mm: 100,
      };
    }),
  );

test.describe("long change maths", () => {
  test("compares the first three years with the last 36 months", () => {
    const c = longChange(record((y) => (y <= 2018 ? 100 : y >= 2020 ? 50 : 999)))!;
    expect(c.earlyYears).toBe("2016–2018");
    expect(c.recentYears).toBe("2020–2022");
    expect(c.months[0]).toMatchObject({ early: 100, recent: 50 });
    expect(c.verdict).toBe("less");
  });
  test("a change under a tenth counts as about the same", () => {
    expect(longChange(record((y) => (y <= 2018 ? 100 : 95)))!.verdict).toBe("similar");
  });
  test("months pointing different ways give no consistent change", () => {
    expect(longChange(record((y, m) => (y <= 2018 ? 100 : m <= 6 ? 50 : 150)))!.verdict).toBe("mixed");
  });
  test("a verdict that vanishes without the flagged months is reported as depending on them", () => {
    // Recent water only looks low in hazy photos.
    const rows = record(
      (y, m) => (y >= 2020 && y < 2022 && m <= 11 ? 10 : 100),
      (y, m) => y >= 2020 && y < 2022 && m <= 11,
    );
    const c = longChange(rows)!;
    expect(c.verdict).toBe("less");
    expect(c.verdictWithoutFlagged).toBe("similar");
  });
  test("a record too short for two separate windows gives nothing", () => {
    expect(longChange(record(() => 10).slice(0, 60))).toBeNull();
  });
});

for (const id of ["bellandur", "ulsoor", "varthur"]) {
  test(`${id}: the page answers whether there is less water, with the numbers behind it`, async ({ page }) => {
    await page.goto(`/lakes/${id}/`);
    const box = page.getByTestId("change");
    await box.scrollIntoViewIfNeeded();
    await expect(box.getByTestId("change-answer")).toContainText("2016–2018");
    await expect(box.getByTestId("change-row")).toHaveCount(12);
    await box.getByText("View the numbers").click();
    await expect(box.getByRole("table")).toBeVisible();
  });
}
