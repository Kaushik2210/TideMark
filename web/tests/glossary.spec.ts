import { expect, test } from "@playwright/test";

const TERMS = ["Open water", "Hectare (ha)", "Optical (Sentinel-2)", "Radar (Sentinel-1)", "Fused month", "Uncertainty (±)", "Haze", "Floating mat", "The two satellites disagree", "Candidate", "Research estimate"];

test("glossary: every term is defined, has its own link, and nothing is empty", async ({ page }) => {
  await page.goto("/glossary/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Words used here");
  const list = page.getByTestId("glossary");
  await expect(list.locator("dt")).toHaveCount(TERMS.length);
  for (const t of TERMS) {
    const dt = list.locator("dt", { hasText: t });
    await expect(dt).toHaveCount(1);
    const id = await dt.getAttribute("id");
    expect(id).toBeTruthy();
    await expect(page.locator(`a[href="#${id}"]`)).toHaveCount(1); // permalink
  }
  for (const d of await list.locator("dd").all()) expect((await d.innerText()).length).toBeGreaterThan(40);
});

test("glossary: reachable from the footer and listed in the sitemap", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Glossary" })).toHaveAttribute("href", /\/glossary\/?$/);
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/glossary/");
});

test("glossary: the warning thresholds quoted match the code's", async ({ page }) => {
  const { DISAGREE } = await import("../src/lib/evidence");
  await page.goto("/glossary/");
  const text = await page.getByTestId("glossary").innerText();
  expect(text).toContain(`${Math.round(DISAGREE.coverage * 100)}%`);
  expect(text).toContain(`${DISAGREE.gapHa} ha`);
  expect(text).toContain(`${DISAGREE.ratio} times`);
});

test("evidence cautions each link to a glossary entry that exists", async ({ page }) => {
  // Bellandur May 2019 is a month where the two satellites disagree.
  await page.goto("/lakes/bellandur/?check=2019-05#evidence-h");
  const links = page.getByTestId("evidence-cautions").getByRole("link", { name: /What does this mean/ });
  await expect(links.first()).toBeVisible();
  const href = await links.first().getAttribute("href");
  expect(href).toMatch(/\/glossary\/#disagree$/);
  await page.goto(href!);
  await expect(page.locator("#disagree")).toBeVisible();
});

test("Ctrl+K finds the glossary, by its name and by a word in its description", async ({ page }) => {
  for (const q of ["glossary", "warning"]) {
    await page.goto("/lakes/");
    await page.getByRole("button", { name: "Search pages and lakes" }).click();
    await page.getByRole("combobox", { name: "Search pages and lakes" }).fill(q);
    await page.getByTestId("palette").getByRole("option", { name: /Glossary/ }).first().click();
    await expect(page).toHaveURL(/\/glossary\/$/);
  }
});
