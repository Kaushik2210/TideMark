import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { ShareButton } from "@/components/ShareButton";
import { formatMonth, withBase } from "@/lib/data";
import { buildDigests } from "@/lib/digest";
import { getLakes } from "@/lib/server-data";
import { siteUrl, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Monthly updates",
  description: "What changed in Bengaluru's lakes this month, with every change judged against the measurement uncertainty.",
  alternates: { types: { "application/atom+xml": `${SITE_URL}/feed.xml` } },
};

export default function UpdatesPage() {
  const digests = buildDigests(12);
  const [latest, ...older] = digests;
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
      <header className="page-hero space-y-4">
        <p className="flex flex-wrap gap-3"><span className="stamp">Every month · Atom feed</span><span className="stamp stamp-alt">Candidates, not verdicts</span></p>
        <h1 className="font-serif">Monthly <em>updates</em></h1>
        <p className="lede">
          A short, plain-language account of each lake every month. Changes smaller than the measurement
          uncertainty are labelled as such instead of being reported as news, and a flag is always a candidate,
          not a confirmed event.
        </p>
        <p className="flex flex-wrap items-center gap-3 text-sm">
          <a className="chip chip-square tone-sun" href={withBase("/feed.xml")}>
            Subscribe (Atom feed)
          </a>
          <span className="text-muted">Works in any feed reader; a new entry appears after each monthly data update.</span>
        </p>
        <p className="flex flex-wrap items-center gap-3 text-sm" data-testid="lake-feeds">
          <span className="text-muted">Only one lake:</span>
          {getLakes().map((l) => (
            <a key={l.id} className="chip chip-square" href={withBase(`/lakes/${l.id}/feed.xml`)}>
              {l.name.replace(" (Halasuru Kere)", "")} (Atom feed)
            </a>
          ))}
        </p>
      </header>

      {[latest, ...older].map((d, k) => (
        <Reveal key={d.month} as="section" aria-labelledby={`m-${d.month}`} className="space-y-4">
          {k === 1 ? <h2 className="font-serif text-2xl font-semibold">Earlier months</h2> : null}
          <details open={k === 0} className="panel p-5">
            <summary className="tap cursor-pointer list-none">
              <span id={`m-${d.month}`} className="font-serif text-3xl font-extrabold italic tracking-tight">{formatMonth(d.month)}</span>
              <span className="num mt-1 block font-mono text-xs uppercase tracking-[0.1em] text-muted">{d.headline.slice(d.headline.indexOf(":") + 2)}</span>
            </summary>
            <div className="mt-4 space-y-5">
              {d.lakes.map((l) => (
                <div key={l.id}>
                  <h3 className="font-serif text-lg font-bold"><Link className="underline underline-offset-4" href={`/lakes/${l.id}/`}>{l.name}</Link></h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted marker:text-border">
                    {l.lines.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                </div>
              ))}
              <ShareButton title={`Tidemark: ${formatMonth(d.month)}`} text={`${d.headline}. Open water from Sentinel satellite data (research estimate, not official).`} url={siteUrl(`/updates/#m-${d.month}`)} label="Share this month" />
            </div>
          </details>
        </Reveal>
      ))}
    </div>
  );
}
