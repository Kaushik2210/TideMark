"use client";

import Link from "next/link";
import { useState } from "react";
import { LAKE_CUSTODIAN_SOURCE, withBase } from "@/lib/data";
import type { CityLake, LakeCustodian, LakeIndex } from "@/lib/types";

type Inventory = "mapped" | "custodians";

const PAGE_SIZE = 24;
const control = "field";

interface AtlasEntry {
  id: string;
  name: string;
  detail: (string | null)[];
  keywords: (string | null)[];
  href?: string;
}

export function LakeAtlas({ places, monitored, custodians }: {
  places: CityLake[];
  monitored: Pick<LakeIndex, "id" | "name" | "name_kn">[];
  custodians: LakeCustodian[];
}) {
  const [inventory, setInventory] = useState<Inventory>("mapped");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const reportedCount = places.filter(lake => !lake.osm).length;

  const mappedEntries: AtlasEntry[] = [
    ...monitored.map((lake) => ({
      id: lake.id, name: lake.name,
      detail: [lake.name_kn, "Monthly measurements"],
      keywords: [lake.name_kn, "Monthly measurements"],
      href: `/lakes/${lake.id}/`,
    })),
    ...places.map((lake) => ({
      id: lake.id, name: lake.name,
      detail: [lake.name_kn === lake.name ? null : lake.name_kn, lake.osm ? lake.kind : "Reported location", lake.register_status?.label ?? null],
      keywords: [lake.name_kn, lake.kind, ...lake.aliases],
      href: `/#lake=${lake.id}&base=monthly`,
    })),
  ];
  const inventoryEntries: AtlasEntry[] = custodians.map((lake) => ({
    id: lake.id, name: lake.name,
    detail: [lake.alternate, lake.agency, lake.zone, lake.ward],
    keywords: [lake.alternate, lake.agency, lake.zone, lake.ward],
  }));
  const entries = inventory === "mapped" ? mappedEntries : inventoryEntries;
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = entries.filter((lake) => {
    const text = [lake.name, ...lake.keywords].join(" ").toLowerCase();
    return terms.every((term) => text.includes(term));
  });

  return (
    <section id="atlas" aria-labelledby="atlas-title" className="panel tone-peacock space-y-4 p-4 sm:p-6">
      <div>
        <h2 id="atlas-title" className="font-serif text-2xl font-semibold">Bengaluru lake atlas</h2>
        <p className="mt-1 text-sm text-muted">
          Explore {mappedEntries.length - reportedCount} mapped water bodies and {reportedCount} reported lake locations. The published custodian list has {custodians.length} records.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className="space-y-1 text-sm font-medium">
          <span className="block">Search lakes</span>
          <input type="search" className={control} value={query}
            placeholder={inventory === "mapped" ? "Name in English or Kannada" : "Name, ward, zone or agency"}
            onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span className="block">Inventory</span>
          <select className={control} value={inventory}
            onChange={(event) => { setInventory(event.target.value as Inventory); setLimit(PAGE_SIZE); }}>
            <option value="mapped">Mapped water bodies</option>
            <option value="custodians">Published custodian list</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <p role="status" className="text-sm text-muted">
          {matches.length ? `Showing ${Math.min(limit, matches.length)} of ${matches.length} ${inventory === "mapped" ? "water bodies" : "records"}` : "No lakes match your search."}
        </p>
        {inventory === "mapped" ? (
          <a href={withBase("/data/city-lakes.geojson")} download className="tap inline-flex items-center text-sm text-accent underline">Download additional outlines</a>
        ) : (
          <a href={LAKE_CUSTODIAN_SOURCE} className="tap inline-flex items-center text-sm text-accent underline">Custodian list source</a>
        )}
      </div>
      {inventory === "custodians" && <p className="text-sm text-muted">Agency, zone, and ward come from the published list. These records have no verified map links in TideMark.</p>}
      {matches.length > 0 && (
        <ul className="grid gap-x-6 sm:grid-cols-2" aria-label={inventory === "mapped" ? "Mapped water bodies" : "Custodian records"}>
          {matches.slice(0, limit).map((lake) => (
            <li key={lake.id} className="min-w-0 border-t border-border">
              {lake.href ? (
                <Link prefetch={false} href={lake.href} className="tap flex flex-col justify-center break-words py-2 hover:bg-surface-2">
                  <span className="font-medium text-accent underline underline-offset-2">{lake.name}</span>
                  <span className="text-sm text-muted">{lake.detail.filter(Boolean).join(" · ")}</span>
                </Link>
              ) : (
                <div className="break-words py-2">
                  <p className="font-medium">{lake.name}</p>
                  <p className="text-sm text-muted">{lake.detail.filter(Boolean).join(" · ")}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {matches.length > PAGE_SIZE && (
        <button className="chip chip-square"
          aria-disabled={matches.length <= limit} type="button" onClick={() => setLimit(Math.min(limit + PAGE_SIZE, matches.length))}>
          {matches.length > limit ? "Show more lakes" : "All results shown"}
        </button>
      )}
    </section>
  );
}
