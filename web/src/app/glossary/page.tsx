import type { Metadata } from "next";
import Link from "next/link";
import { DISAGREE } from "@/lib/evidence";

export const metadata: Metadata = {
  title: "Glossary",
  description: "Plain-language meanings of the terms used on Tidemark, including what each warning means.",
};

const TERMS: { id: string; term: string; body: React.ReactNode }[] = [
  {
    id: "open-water",
    term: "Open water",
    body: "Lake surface the satellites can see as water. Dry lakebed, and water hidden under floating plants, is not counted, so a green lake can read lower than it looks from the shore.",
  },
  {
    id: "hectare",
    term: "Hectare (ha)",
    body: "10,000 square metres, about the size of a football pitch and a half. Every area on the site is in hectares.",
  },
  {
    id: "optical",
    term: "Optical (Sentinel-2)",
    body: "A month measured from a satellite photograph, the way a camera sees. It is the most direct reading but clouds block it, and in the monsoon there is often no clear photo.",
  },
  {
    id: "radar",
    term: "Radar (Sentinel-1)",
    body: "A month measured with radar, which sees through cloud and works at night. It defines water a little differently from a photo, so a jump across a change of sensor can be a quirk of the method.",
  },
  {
    id: "fused",
    term: "Fused month",
    body: "A month where the photo was clear over part of the lake and radar filled in the rest. Each month is labelled photo, fused or radar, and the label travels with every number.",
  },
  {
    id: "uncertainty",
    term: "Uncertainty (±)",
    body: "A rough edge-of-the-water margin, about half a pixel around the shoreline. It is not a statistical confidence interval, and a change smaller than the combined margin of the two months is not treated as real.",
  },
  {
    id: "haze",
    term: "Haze",
    body: "Thin cloud or haze that the satellite's own cloud mask missed and that can make water look different. A month whose photo shows it is flagged, and its figure carries a warning.",
  },
  {
    id: "floating-mat",
    term: "Floating mat",
    body: "A flag for months when a large share of the water looks covered by floating vegetation. It cannot tell algae from plants and is not validated; it marks a condition, not an event.",
  },
  {
    id: "disagree",
    term: "The two satellites disagree",
    body: (
      <>
        The warning shown when the photo saw at least {Math.round(DISAGREE.coverage * 100)}% of the lake, yet photo and radar
        differ by at least {DISAGREE.gapHa} ha and one is at least {DISAGREE.ratio} times the other. It does not say which is
        right. See <Link className="underline" href="/methodology/#warnings">when a figure gets a warning</Link>.
      </>
    ),
  },
  {
    id: "candidate",
    term: "Candidate",
    body: "A possible bloom, foam or rapid change spotted by an automated rule. A candidate is a prompt to look, not a confirmed event, and foam detection failed its validation.",
  },
  {
    id: "estimate",
    term: "Research estimate",
    body: "A number from free satellite data and a documented method, with its uncertainty stated. It is not an official measurement, a legal boundary or a statement about water quality.",
  },
];

export default function GlossaryPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <header className="page-hero space-y-4">
        <p><span className="stamp">Plain language</span></p>
        <h1 className="font-serif">Words used <em>here</em></h1>
        <p className="lede">
          What the terms on the lake pages mean, and what each warning does and does not say. The full working is on the{" "}
          <Link className="underline" href="/methodology/">method page</Link>.
        </p>
      </header>
      <dl className="space-y-6" data-testid="glossary">
        {TERMS.map((t) => (
          <div key={t.id} className="panel space-y-1 p-5">
            <dt id={t.id} className="scroll-mt-24 font-serif text-xl font-semibold">
              {t.term}{" "}
              <a className="tap text-muted underline" href={`#${t.id}`} aria-label={`Link to ${t.term}`}>#</a>
            </dt>
            <dd className="max-w-2xl leading-relaxed">{t.body}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
