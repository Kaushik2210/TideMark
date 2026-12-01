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
      <header className="space-y-2">
        <h1 className="font-serif text-4xl font-semibold">The lakes in your month</h1>
        <p className="max-w-2xl text-muted">
          Pick a month, a birthday month or the month you moved here, and see each lake as the satellite record has it. Figures are estimates
          with an uncertainty; a month without a usable scene says so instead of guessing.
        </p>
      </header>
      <MomentPicker lakes={lakes.map((l) => ({ id: l.id, name: l.name, bbox: l.bbox }))} series={series} />
    </div>
  );
}
