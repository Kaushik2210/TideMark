import { expect, test } from "@playwright/test";

test("the atlas finds custodian records by alternate name and keeps mapped links", async ({ page }) => {
  await page.goto("/lakes/");
  const atlas = page.getByRole("region", { name: "Bengaluru lake atlas" });
  await atlas.getByLabel("Search lakes").fill("Agara");
  await expect(atlas.getByRole("link", { name: /Agara Lake/ }).first()).toHaveAttribute("href", /#lake=.+&base=monthly/);

  await atlas.getByLabel("Inventory").selectOption("custodians");
  await atlas.getByLabel("Search lakes").fill("Yelchenahalli Lake");
  await expect(atlas.getByText("Annappanakere", { exact: true })).toBeVisible();
  await expect(atlas.getByRole("link", { name: "Custodian list source" })).toHaveAttribute("href", /citizenmatters\.in/);

  await atlas.getByLabel("Search lakes").fill("a nonexistent Bengaluru lake");
  await expect(atlas.getByRole("status")).toContainText("No lakes match");
});

test("an unnamed mapped lake opens the monthly explorer", async ({ page }) => {
  await page.route("**/api/data/v1/item/tiles/**", route => route.abort());
  await page.goto("/lakes/");
  const atlas = page.getByRole("region", { name: "Bengaluru lake atlas" });
  await atlas.getByLabel("Search lakes").fill("Unnamed lake");
  const firstLake = atlas.getByRole("link", { name: /Unnamed lake/ }).first();
  const href = await firstLake.getAttribute("href");
  const id = new URLSearchParams(href?.split("#")[1]).get("lake");
  expect(id).toMatch(/^(way|relation)-\d+$/);
  await firstLake.click();
  await expect(page.getByLabel("Find a mapped lake")).toHaveValue(id!);
  await expect(page.getByTestId("base-monthly")).toHaveAttribute("aria-pressed", "true");
});
