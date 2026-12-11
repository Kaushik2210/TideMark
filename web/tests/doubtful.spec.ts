import { expect, test } from "@playwright/test";
import { lakeRecords } from "../src/lib/records";
import { sameMonth } from "../src/lib/sameMonth";
import type { Row } from "../src/lib/types";

const row = (month: string, area: number, radar = area): Row => ({
  month, source: "optical", area_ha: area, unc_ha: 1, confidence: 1, optical_date: null, optical_coverage: 1,
  optical_ha: area, radar_ha: radar, radar_scenes: 2, ndci_median: null, fai_frac: null, floating_mat: false,
  foam_ha: null, haze: false, chl_high: null, rain_mm: null,
});

test.describe("doubtful months are marked where they are used", () => {
  // The last month's camera and radar readings are far apart.
  const rows = [row("2020-03", 30), row("2020-04", 40), row("2021-03", 4, 25)];

  test("a record that rests on one says so", () => {
    const records = lakeRecords(rows);
    expect(records.find((r) => r.id === "drop")!.note).toContain("the two satellites disagree");
    expect(records.find((r) => r.id === "fullest")!.note).not.toContain("disagree");
  });
  test("the same-month ranking marks it", () => {
    const entries = sameMonth(rows, "2020-03")!.entries;
    expect(entries.find((e) => e.month === "2021-03")!.doubt).toBe("the two satellites disagree");
    expect(entries.find((e) => e.month === "2020-03")!.doubt).toBeNull();
  });
});
