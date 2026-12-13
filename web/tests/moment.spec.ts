import { expect, test } from "@playwright/test";

test("your month: a hash link shows that month, with figures and an honest caveat", async ({ page }) => {
  await page.goto("/moment/#2019-08");
  await expect(page.getByTestId("moment-title")).toContainText("Aug 2019");
  expect(await page.getByTestId("moment-card").count()).toBeGreaterThanOrEqual(3);
  await expect(page.locator("#mo-m")).toHaveValue("8");
  await expect(page.locator("#mo-y")).toHaveValue("2019");
  await expect(page.getByTestId("moment-card").first()).toContainText(/ha/);
});

test("your month: choosing a month updates the cards and the link", async ({ page }) => {
  await page.goto("/moment/");
  await page.locator("#mo-y").selectOption("2017");
  await page.locator("#mo-m").selectOption("9");
  await expect(page.getByTestId("moment-title")).toContainText("Sep 2017");
  expect(page.url()).toContain("#2017-09");
  await expect(page.getByTestId("moment-card").first().getByRole("img")).toHaveAttribute("aria-label", /Sep 2017/, { timeout: 10_000 });
});

test("your month: a nonsense or out-of-range hash falls back to the latest month", async ({ page }) => {
  await page.goto("/moment/#1999-01");
  await expect(page.getByTestId("moment-title")).toContainText(/Showing [A-Z][a-z]{2} 20\d\d/);
  await expect(page.getByTestId("moment-title")).not.toContainText("1999");
});

test("your month: reachable from the palette", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("lake-map")).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search pages and lakes" });
  await expect(search).toBeFocused();
  await search.fill("your month");
  await expect(page.getByRole("option", { name: /The lakes in your month/ })).toBeVisible();
  await search.press("Enter");
  await expect(page).toHaveURL(/moment\/$/);
});
