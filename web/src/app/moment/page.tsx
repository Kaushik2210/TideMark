import type { Metadata } from "next";
import { MomentPicker } from "@/components/MomentPicker";
import { getLakes, getSeries } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Your month",
  description: "Pick any month since 2016 and see how Bengaluru's lakes looked then, from satellite data, and how that compares with now.",
};

export default function MomentPage() {
  const lakes = getLakes();
  const series = Object.fromEntries(lakes.map((l) => [l.id, getSeries(l.id)]));
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <header className="page-hero space-y-4">
        <p><span className="stamp">Any month since 2016</span></p>
        <h1 className="font-serif">The lakes in <em>your month</em></h1>
        <p className="lede">
          Pick a month, a birthday month or the month you moved here, and see each lake as the satellite record has it. Figures are estimates
          with an uncertainty; a month without a usable scene says so instead of guessing.
        </p>
      </header>
      <MomentPicker lakes={lakes.map((l) => ({ id: l.id, name: l.name, bbox: l.bbox }))} series={series} />
    </div>
  );
}
