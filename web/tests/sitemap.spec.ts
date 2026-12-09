import { expect, test } from "@playwright/test";
import { lakes } from "./latest";

test("sitemap lists every public page and every lake once", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.ok()).toBe(true);
  const xml = await res.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(new Set(locs).size).toBe(locs.length);
  for (const p of ["/", "/lakes/", "/moment/", "/story/", "/data/", "/methodology/", "/contribute/", "/updates/"]) {
    expect(locs.some((u) => u.endsWith(p) && u.startsWith("https://"))).toBe(true);
  }
  for (const l of lakes) expect(locs.some((u) => u.endsWith(`/lakes/${l.id}/`))).toBe(true);
  expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}/);
});

test("every sitemap page exists on the site", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const m of xml.matchAll(/<loc>https:\/\/[^/]+(?:\/TideMark)?([^<]*)<\/loc>/g)) {
    const res = await request.get(m[1] || "/");
    expect(res.status(), m[1]).toBe(200);
  }
});
