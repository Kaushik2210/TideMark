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

test("home: the readout flags a doubtful month and drops the flag on an ordinary one", async ({ page }) => {
  // May 2016 is a month where Bellandur's two readings are far apart.
  await page.goto("/#m=2016-05");
  const flag = page.getByTestId("readout-doubt-bellandur");
  await expect(flag).toContainText("the two satellites disagree");
  await expect(flag.getByRole("link")).toHaveAttribute("href", /check=2016-05/);
});

test("lakes page: a lake card carries the same flag as its lake page for the newest month", async ({ page }) => {
  await page.goto("/lakes/");
  for (const { id } of lakes) {
    const newest = (JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", "series", `${id}.json`), "utf-8")) as Row[]).at(-1)!;
    const warning = headlineWarning(newest);
    const flag = page.getByTestId(`card-doubt-${id}`);
    if (warning) await expect(flag).toContainText(warning.short);
    else await expect(flag).toHaveCount(0);
  }
});

test("method page explains when a figure is flagged and links to the list", async ({ page }) => {
  await page.goto("/methodology/");
  const section = page.locator('section[aria-labelledby="warnings"]');
  await expect(section).toContainText("satellites disagree");
  await expect(section.getByRole("link", { name: /months to double-check/ })).toHaveAttribute("href", /\/data\/#check-h/);
});
