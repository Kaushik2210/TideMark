"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { REPO, formatMonth } from "@/lib/data";
import type { Freshness } from "@/lib/freshness";

const FOOT_LINKS: { href: string; label: string; external?: boolean }[] = [
  { href: REPO, label: "Source code and data on GitHub", external: true },
  { href: "/data/", label: "Downloads and licences" },
  { href: "/contribute/", label: "Contribute" },
  { href: "/updates/", label: "Monthly updates" },
  { href: "/glossary/", label: "Glossary" },
  { href: "/story/", label: "The story" },
  { href: "/moment/", label: "Your month" },
];

export function SiteFooter({ fresh }: { fresh?: Freshness }) {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/embed")) return null;
  return (
    <footer className="relative mt-10 border-t-2 border-fg bg-surface">
      <div className="bunting bunting-up absolute inset-x-0 -top-[calc(.625rem+2px)]" aria-hidden="true" />
      <div className="kolam pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-4 text-sm text-muted">
            {fresh ? (
              <p data-testid="freshness" className="num text-fg">
                {fresh.allThrough ? `Data complete through ${formatMonth(fresh.allThrough)}` : "Some lakes have no usable scene yet"}
                {fresh.behind.length ? `; ${fresh.behind.map((b) => `${b.id} ${b.month ? "to " + formatMonth(b.month) : "has none"}`).join(", ")} is behind the others.` : "."}
                {" "}Months are added once a month, after the month ends.
              </p>
            ) : null}
            <p className="max-w-3xl text-base text-fg">
              <strong className="marker">Research project, not an official assessment.</strong> Tidemark
              estimates open-water area and flags candidate signals from free satellite data. Most signals are
              not validated (see <Link className="underline decoration-2 underline-offset-4" href="/methodology/">the method</Link>); nothing
              here is a legal boundary determination, a water-quality measurement, or advice.
            </p>
            <p className="max-w-3xl rounded-xl border-2 border-border bg-surface p-4">
              Contains modified Copernicus Sentinel data. Lake outlines and base map © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap; monthly imagery: Copernicus Sentinel-2 L2A; 2025 reference mosaic: EOxCloudless 2025 by EOX IT Services GmbH.
              Rainfall: Open-Meteo (CC BY 4.0, ERA5). Land cover: ESA WorldCover (CC BY 4.0). Lost-lake
              points: Wikipedia contributors (CC BY-SA 4.0). Code MIT; derived data CC BY 4.0 unless noted.
            </p>
          </div>
          <nav aria-label="Footer">
            <p className="eyebrow tone-peacock mb-3"><b>↗</b>Keep exploring</p>
            <ul className="chip-row flex flex-wrap gap-2.5 lg:flex-col lg:items-start">
              {FOOT_LINKS.map((l) => (
                <li key={l.href}>
                  {l.external ? (
                    <a className="chip chip-square" href={l.href}>{l.label}</a>
                  ) : (
                    <Link className="chip chip-square" href={l.href}>{l.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mega-word mt-8 -mb-2 overflow-x-clip" aria-hidden="true" />
      </div>
    </footer>
  );
}
