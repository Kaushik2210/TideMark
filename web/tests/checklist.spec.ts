import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { headlineWarning } from "../src/lib/evidence";
import type { Row } from "../src/lib/types";
import { lakes } from "./latest";

const doubtful = (id: string) =>
  (JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", "series", `${id}.json`), "utf-8")) as Row[]).filter((r) => headlineWarning(r));

test("data page: every doubtful month is listed, and a link opens it with its evidence", async ({ page }) => {
  await page.goto("/data/");
  const box = page.getByTestId("checklist");
  for (const { id } of lakes) {
    await expect(box.locator(`[data-lake="${id}"] tbody tr`)).toHaveCount(doubtful(id).length);
  }
  const month = doubtful("bellandur")[0].month;
  await box.locator('[data-lake="bellandur"] summary').click();
  await box.locator(`[data-lake="bellandur"] a[href*="check=${month}"]`).click();
  await expect(page.getByLabel("Month to check")).toHaveValue(month);
});

test("lake page: a nonsense month in the address is ignored", async ({ page }) => {
  await page.goto("/lakes/bellandur/?check=1999-13");
  await expect(page.getByLabel("Month to check")).toHaveValue(/^20\d\d-\d\d$/);
});
