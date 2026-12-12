import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { headlineWarning } from "../src/lib/evidence";
import type { Row } from "../src/lib/types";
import { lakes } from "./latest";

for (const { id, name } of lakes) {
  test(`${id}: has its own Atom feed with only its own lake in it`, async ({ request, page }) => {
    const res = await request.get(`/lakes/${id}/feed.xml`);
    expect(res.headers()["content-type"]).toMatch(/xml/);
    const xml = await res.text();
    expect(xml.match(/<entry>/g)?.length).toBe(12);
    expect(xml).toContain(`/lakes/${id}/feed.xml`);
    expect(xml).not.toMatch(/undefined|NaN/);
    for (const other of lakes.filter((l) => l.id !== id)) expect(xml).not.toContain(other.name.split(" ")[0] + " Lake:");
    expect(xml).toContain(name.split(" ")[0]);

    // A doubtful latest month must carry its warning into the feed.
    const rows = JSON.parse(readFileSync(path.join(__dirname, "..", "public", "data", "series", `${id}.json`), "utf-8")) as Row[];
    const w = headlineWarning(rows.at(-1)!);
    if (w) expect(xml).toContain("Treat with caution");

    // It is advertised to feed readers and linked from the page.
    await page.goto(`/lakes/${id}/`);
    await expect(page.locator('link[rel="alternate"][type="application/atom+xml"]').first()).toHaveAttribute("href", new RegExp(`/lakes/${id}/feed\\.xml`));
    await expect(page.getByRole("link", { name: /Follow .* \(Atom feed\)/ })).toHaveAttribute("href", new RegExp(`/lakes/${id}/feed\\.xml`));
  });
}

test("updates page links every lake's own feed", async ({ page }) => {
  await page.goto("/updates/");
  const box = page.getByTestId("lake-feeds");
  await expect(box.getByRole("link")).toHaveCount(lakes.length);
  for (const { id } of lakes) await expect(box.locator(`a[href$="/lakes/${id}/feed.xml"]`)).toHaveCount(1);
});
