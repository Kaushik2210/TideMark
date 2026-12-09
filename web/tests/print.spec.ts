import { expect, test } from "@playwright/test";

test("lake page prints without site chrome and carries its address and caveat", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  await expect(page.getByTestId("print-note")).toBeHidden(); // screen: not shown
  await page.getByRole("button", { name: "Print or save as PDF" }).waitFor();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("print-note")).toBeVisible();
  await expect(page.getByTestId("print-note")).toContainText("/lakes/bellandur/");
  await expect(page.getByTestId("print-note")).toContainText("not an official assessment");
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.getByTestId("ledger")).toBeVisible(); // the content itself stays
  await page.emulateMedia({ media: "screen" });
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeVisible();
});

test("print button calls the print dialog", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  await page.evaluate(() => { (window as unknown as { __p: number }).__p = 0; window.print = () => { (window as unknown as { __p: number }).__p++; }; });
  await page.getByRole("button", { name: "Print or save as PDF" }).click();
  expect(await page.evaluate(() => (window as unknown as { __p: number }).__p)).toBe(1);
});
