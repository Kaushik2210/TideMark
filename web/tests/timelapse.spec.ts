import { expect, test } from "@playwright/test";

test("time-lapse: nothing loads until Play, then months advance and the scrubber can jump", async ({ page }) => {
  const extentReqs: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/data/extents/")) extentReqs.push(r.url()); });
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("timelapse");
  await box.scrollIntoViewIfNeeded();
  const before = extentReqs.length; // the Then and now section loads its two months on its own
  const pos = page.locator("#tl-pos");
  expect(Number(await pos.inputValue())).toBeGreaterThan(100);
  await page.locator("#tl-speed").selectOption("Fast");
  await box.getByRole("button", { name: "Play" }).click();
  await expect(box.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 15_000 });
  expect(extentReqs.length).toBeGreaterThan(before + 20);
  await expect.poll(async () => Number(await pos.inputValue()), { timeout: 8000 }).toBeLessThan(20);
  await box.getByRole("button", { name: "Pause" }).click();
  await pos.fill("0");
  await expect(box.getByRole("img")).toHaveAttribute("aria-label", /Jan 2016/);
});

test("time-lapse: the dry month is stated as such, not filled in", async ({ page }) => {
  await page.goto("/lakes/bellandur/");
  const box = page.getByTestId("timelapse");
  await box.scrollIntoViewIfNeeded();
  await box.getByRole("button", { name: "Play" }).click();
  await expect(box.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 15_000 });
  await box.getByRole("button", { name: "Pause" }).click();
  await page.locator("#tl-pos").fill("62");
  await expect(box.getByRole("img")).toHaveAttribute("aria-label", /open-water outline for/);
  await expect(page.locator("label[for=tl-pos]")).toContainText("Month:");
});

test("dry months are dry, not failed downloads", async ({ page }) => {
  const failed: string[] = [];
  page.on("response", (r) => { if (r.url().includes("/data/extents/") && !r.ok()) failed.push(r.url()); });
  await page.goto("/lakes/bellandur/");
  await page.locator("#tn-b").selectOption("2021-03");
  await expect(page.getByTestId("thennow")).not.toContainText("could not be loaded");
  const box = page.getByTestId("timelapse");
  await box.getByRole("button", { name: "Play" }).click();
  await expect(box.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("timelapse-status")).toHaveText("");
  await page.goto("/moment/#2021-03");
  await expect(page.getByText("No open water mapped (0 ha)").first()).toBeVisible();
  expect(failed).toEqual([]);
});

test("time-lapse: saving produces a WebM download", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/lakes/ulsoor/");
  const box = page.getByTestId("timelapse");
  await box.scrollIntoViewIfNeeded();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 25_000 }),
    box.getByRole("button", { name: /Save as video/ }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe("tidemark-ulsoor-timelapse.webm");
});
