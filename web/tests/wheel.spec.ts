import { expect, test } from "@playwright/test";

test("seasonal wheel: summary, table and a year laid over it", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("wheel");
  await box.scrollIntoViewIfNeeded();
  await expect(page.getByTestId("wheel-summary")).toContainText(/typically fullest in [A-Z][a-z]+ \(median [\d.]+ ha\) and lowest in/);
  await expect(box.getByRole("img")).toHaveAttribute("aria-label", /wheel of the year/);
  await box.getByText("View the wheel as a table").click();
  await expect(box.locator("tbody tr")).toHaveCount(12);
  await expect(box.locator("thead")).not.toContainText("2019");
  await page.locator("#wh-year").selectOption("2019");
  await expect(box.locator("thead")).toContainText("2019");
  await expect(box.getByRole("img")).toHaveAttribute("aria-label", /with 2019 laid over it/);
  await expect(box.locator("svg circle[r='4']").first()).toBeVisible();
});

test("seasonal wheel: a month with no usable scene is a gap, never a zero", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("wheel");
  await box.scrollIntoViewIfNeeded();
  await box.getByText("View the wheel as a table").click();
  await page.locator("#wh-year").selectOption("2016");
  // 2016 has gaps (some months have no scene): the table says so in words and the line has fewer than 12 markers.
  const markers = await box.locator("svg circle[r='4']").count();
  const gaps = await box.getByText("no usable scene", { exact: true }).count();
  expect(markers + gaps).toBe(12);
});
