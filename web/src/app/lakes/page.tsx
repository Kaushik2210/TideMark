import type { Metadata } from "next";
import { LakeAtlas } from "@/components/LakeAtlas";
import { LakesExplorer } from "@/components/LakesExplorer";
import { getCityLakes, getLakeCustodians, getLakes, getSeries } from "@/lib/server-data";

export const metadata: Metadata = { title: "Lakes" };

export default function LakesPage() {
  const lakes = getLakes();
  const series = Object.fromEntries(lakes.map((l) => [l.id, getSeries(l.id)]));
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <header>
        <h1 className="font-serif text-4xl font-semibold">Lakes</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Find a Bengaluru lake in the atlas or compare monthly measurements, rainfall and flagged
          events for Bellandur, Varthur and Ulsoor.
        </p>
      </header>
      <LakeAtlas places={getCityLakes()} custodians={getLakeCustodians()}
        monitored={lakes.map(({ id, name, name_kn }) => ({ id, name, name_kn }))} />
      <LakesExplorer lakes={lakes} series={series} />
    </div>
  );
}
