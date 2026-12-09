import { expect, test } from "@playwright/test";

test("a BBMP location without a mapped outline opens as a reported point", async ({ page }) => {
  await page.goto("/lakes/");
  const atlas = page.getByRole("region", { name: "Bengaluru lake atlas" });
  await atlas.getByLabel("Search lakes").fill("Malagala");
  await atlas.getByRole("link", { name: /Malagala.*Reported location/ }).click();
  await expect(page.getByLabel("Find a mapped lake")).toHaveValue("bbmp-live-7");
  await expect(page.getByText("Reported location · BBMP lake list")).toBeVisible();
  await expect(page.getByRole("button", { name: "Focus reported lake location: Malagala" })).toBeVisible();
});

test("the atlas recognises a government lake name on an existing outline", async ({ page }) => {
  await page.goto("/lakes/");
  const atlas = page.getByRole("region", { name: "Bengaluru lake atlas" });
  await atlas.getByLabel("Search lakes").fill("Nagavara");
  await expect(atlas.getByRole("link", { name: /Nagawara Lake/ })).toHaveAttribute("href", /#lake=way-30414489/);
});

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

test("a surveyed lake marker links to its field survey", async ({ page }) => {
  await page.goto("/#lake=bbmp-live-156&base=monthly");
  await expect(page.getByLabel("Find a mapped lake")).toHaveValue("bbmp-live-156");
  await expect(page.getByRole("link", { name: "Reported location · EMPRI field survey" })).toHaveAttribute("href", /0a901419-0ec5-47cd-ac31-5e504b855ca1\.pdf#page=34$/);
  await expect(page.getByRole("button", { name: "Focus reported lake location: Srinivasapura Lake" })).toBeVisible();
});

test("the previous Devsandra marker link opens its verified outline", async ({ page }) => {
  await page.goto("/#lake=bbmp-live-63&base=monthly");
  await expect(page.getByLabel("Find a mapped lake")).toHaveValue("way-44999246");
  await expect(page.getByRole("link", { name: "Mapped outline · OpenStreetMap contributors" })).toHaveAttribute("href", /openstreetmap\.org\/way\/44999246/);
});

test("Bhimana Kuppe shows dated water evidence and its disputed active status", async ({ page }) => {
  await page.goto("/lakes/");
  const atlas = page.getByRole("region", { name: "Bengaluru lake atlas" });
  await atlas.getByLabel("Search lakes").fill("Bhimana Kuppe");
  await atlas.getByRole("link", { name: /Bheemanakuppa Lake.*Active status disputed/ }).click();
  await expect(page.getByLabel("Find a mapped lake")).toHaveValue("way-253596652");
  await expect(page.getByText("Active status disputed", { exact: true })).toBeVisible();
  await expect(page.getByText(/Sentinel-2 detected about 24 ha of open water on 23 November 2026/)).toBeVisible();
  await expect(page.getByText(/Sentinel-1 radar indicated water on 8 December/)).toBeVisible();
  await expect(page.getByText(/survey 177 \(0\.29 ha\)/)).toBeVisible();
  await expect(page.getByText(/the published point falls in survey 177/)).toBeVisible();
  await expect(page.getByRole("link", { name: "December 2025 Council reply" })).toHaveAttribute("href", /18122025.*#page=11$/);
});
