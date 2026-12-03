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
      <header className="page-hero space-y-4">
        <p className="flex flex-wrap gap-3"><span className="stamp">Atlas · {getCityLakes().length} mapped water bodies</span><span className="stamp stamp-alt">3 measured monthly</span></p>
        <h1 className="font-serif">Lakes <span lang="kn" className="text-[0.55em] font-bold text-accent">ಕೆರೆಗಳು</span></h1>
        <p className="lede">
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
