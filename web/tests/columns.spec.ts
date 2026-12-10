import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { COLUMNS } from "../src/lib/columns";

test("the column guide documents every column of every monthly CSV, and nothing else", () => {
  const dir = join(__dirname, "..", "public", "downloads");
  const files = readdirSync(dir).filter((f) => f.endsWith("_monthly.csv"));
  expect(files.length).toBeGreaterThan(0);
  const documented = COLUMNS.map((c) => c.name);
  for (const f of files) {
    const header = readFileSync(join(dir, f), "utf8").split(/\r?\n/)[0].split(",");
    expect(header, f).toEqual(documented);
  }
});

test("data page shows the column guide", async ({ page }) => {
  await page.goto("/data/");
  const box = page.getByTestId("columns");
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByTestId("column-row")).toHaveCount(COLUMNS.length);
  await expect(box).toContainText("Not a statistical confidence interval");
});
