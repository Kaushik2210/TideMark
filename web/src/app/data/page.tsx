import type { Metadata } from "next";
import { REPO, repoFile, withBase } from "@/lib/data";
import { ColumnGuide } from "@/components/ColumnGuide";
import { CopyBlock } from "@/components/CopyBlock";
import { DoubtfulMonths } from "@/components/DoubtfulMonths";
import { formatMonth } from "@/lib/data";
import { getLakes, getSeries } from "@/lib/server-data";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Data downloads" };

interface Item {
  file: string;
  path?: string;
  what: string;
  licence: string;
}

export default function DataPage() {
  const lakes = getLakes();
  const items: Item[] = [
    ...lakes.map((l) => ({
      file: `${l.id}_monthly.csv`,
      what: `${l.name}: monthly water area, source, uncertainty, rainfall and candidate flags`,
      licence: "CC BY 4.0",
    })),
    { file: "events.csv", what: "All flagged candidate events, with rain context", licence: "CC BY 4.0" },
    { file: "lakes.geojson", what: "Three monitored lake outlines with area and provenance", licence: "ODbL 1.0" },
    { file: "city-lakes.geojson", path: "/data/city-lakes.geojson", what: "Additional atlas outlines, names, aliases and OpenStreetMap references", licence: "ODbL 1.0" },
    { file: "bbmp-lake-locations.geojson", path: "/data/bbmp-lake-locations.geojson", what: "BBMP lake locations reviewed against the active lake list and atlas outlines", licence: "Public domain and ODbL 1.0" },
    { file: "lake-custodians.json", path: "/data/lake-custodians.json", what: "Published custodian records with names, agencies, zones and wards", licence: "Source facts" },
    { file: "ghost_lakes.geojson", what: "Lost lakes: approximate points with the use today", licence: "CC BY-SA 4.0" },
    { file: "ground_truth.csv", what: "26 dated, sourced events used for validation", licence: "CC BY 4.0 (facts and our wording)" },
  ];
  const rows = getSeries(lakes[0].id);
  const last = formatMonth(rows[rows.length - 1].month);
  const apa = `Tidemark contributors. (2026). Tidemark: Bengaluru lakes from space (data through ${last}) [Data set and software]. ${SITE_URL}/`;
  const bib = `@misc{tidemark,
  author = {{Tidemark contributors}},
  title = {Tidemark: Bengaluru lakes from space},
  year = {2026},
  note = {Data through ${last}. Satellite-derived research estimates.},
  url = {${SITE_URL}/}
}`;
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-10 sm:px-6">
      <header className="page-hero space-y-4">
        <p className="flex flex-wrap gap-3"><span className="stamp">Open data · CC BY 4.0</span><span className="stamp stamp-alt">Code · MIT</span></p>
        <h1 className="font-serif">Data <em>downloads</em></h1>
        <p className="lede">
          Everything on this site comes from these files. They are research outputs, unvalidated in the
          ways described on the <a className="underline" href={withBase("/methodology/")}>method page</a>.
        </p>
      </header>

      <section aria-labelledby="files-h" className="space-y-3">
        <h2 id="files-h" className="font-serif text-2xl font-semibold">Files</h2>
        <div className="panel overflow-x-auto p-3 sm:p-4" tabIndex={0} role="region" aria-label="Table (scrolls sideways on small screens)">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="sr-only">Downloadable files and their licences</caption>
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-2 pr-3 font-medium">File</th>
                <th scope="col" className="py-2 pr-3 font-medium">Contents</th>
                <th scope="col" className="py-2 font-medium">Licence</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.file} className="border-t border-border align-top">
                  <th scope="row" className="py-2 pr-3 font-normal">
                    <a className="tap inline-flex items-center underline" href={withBase(i.path ?? `/downloads/${i.file}`)} download>{i.file}</a>
                  </th>
                  <td className="py-2 pr-3">{i.what}</td>
                  <td className="py-2">{i.licence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">
          More (Parquet time series, per-date optical extents, monthly fused extents as GeoJSON, rainfall,
          health and encroachment results) is in the <a className="underline" href={REPO}>repository&apos;s data folder</a>.
        </p>
      </section>

      <section aria-labelledby="cols-h" className="space-y-3">
        <h2 id="cols-h" className="font-serif text-2xl font-semibold">What the CSV columns mean</h2>
        <ColumnGuide />
      </section>

      <section aria-labelledby="check-h" className="space-y-3">
        <h2 id="check-h" className="font-serif text-2xl font-semibold">Months to double-check</h2>
        <DoubtfulMonths lakes={lakes.map((l) => ({ id: l.id, name: l.name.replace(" (Halasuru Kere)", ""), rows: getSeries(l.id) }))} />
      </section>

      <section aria-labelledby="cite-h" className="space-y-4">
        <h2 id="cite-h" className="font-serif text-2xl font-semibold">Cite this</h2>
        <p className="max-w-2xl text-muted">
          No DOI has been minted yet, so cite the address and the month the data run through. A <code>CITATION.cff</code> in the
          repository gives the same details to reference managers. The year is when this citation was written, not a publication date.
        </p>
        <CopyBlock label="APA" text={apa} />
        <CopyBlock label="BibTeX" text={bib} />
      </section>

      <section aria-labelledby="lic-h" className="space-y-3">
        <h2 id="lic-h" className="font-serif text-2xl font-semibold">Licences and attribution</h2>
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li>Code: MIT. Derived data: CC BY 4.0, except where the table says otherwise.</li>
          <li>Lake outlines are © OpenStreetMap contributors and stay under the ODbL (share-alike, keep attribution).</li>
          <li>The lost-lake points come from Wikipedia text and are CC BY-SA 4.0; they are kept as a separate file.</li>
          <li>Rainfall is from Open-Meteo (CC BY 4.0) and must stay non-commercial under their free-tier terms.</li>
          <li>Contains modified Copernicus Sentinel data.</li>
        </ul>
        <p className="max-w-3xl text-sm text-muted">
          Suggested citation: &ldquo;Tidemark, satellite-derived water extent of Bengaluru lakes (research
          estimates, unvalidated), {REPO}.&rdquo; Full licence text:{" "}
          <a className="underline" href={repoFile("LICENSE-DATA.md")}>LICENSE-DATA.md</a>.
        </p>
      </section>
    </div>
  );
}
