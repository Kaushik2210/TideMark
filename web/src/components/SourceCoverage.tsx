import { sourceCoverage } from "@/lib/coverage";
import { SOURCE_LABEL, type Row, type Source } from "@/lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Shape and fill both change with the source, so the strip does not depend on colour alone. */
const CELL: Record<Source, { style: React.CSSProperties; label: string }> = {
  optical: { label: "photo", style: { background: "var(--optical)" } },
  fused: { label: "photo and radar", style: { background: "linear-gradient(135deg, var(--optical) 50%, var(--radar) 50%)" } },
  radar: { label: "radar only", style: { background: "var(--radar)", borderRadius: "999px" } },
  none: { label: "nothing usable", style: { background: "transparent", border: "1.5px dashed var(--muted)" } },
};
const ORDER: Source[] = ["optical", "fused", "radar", "none"];

export function SourceCoverage({ rows, name }: { rows: Row[]; name: string }) {
  const c = sourceCoverage(rows);
  const radarShare = Math.round(((c.counts.radar + c.counts.fused) / c.total) * 100);
  return (
    <div className="space-y-4" data-testid="coverage">
      <p className="max-w-2xl" data-testid="coverage-summary">
        Of {c.total} months, {c.counts.optical} from Sentinel-2 photos, {c.counts.fused} from photo and radar together,{" "}
        {c.counts.radar} from radar alone and {c.counts.none} with nothing usable. Radar helped fill {radarShare}% of the months.
      </p>

      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted" aria-label="Key">
        {ORDER.map((s) => (
          <li key={s}>
            <span aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 align-middle" style={CELL[s].style} />
            {SOURCE_LABEL[s].replace(/ \(.*\)/, "")}
          </li>
        ))}
      </ul>

      <div className="max-w-2xl space-y-1" role="img" aria-label={`Source of each month for ${name}; the table below lists the same counts`}>
        {c.years.map((y) => (
          <div key={y.year} className="num grid grid-cols-[2.75rem_1fr] items-center gap-x-2 text-sm">
            <span aria-hidden="true">{y.year}</span>
            <span className="grid grid-cols-12 gap-1">
              {y.cells.map((s, i) =>
                s ? (
                  <span key={i} data-testid="coverage-cell" title={`${MONTHS[i]} ${y.year}: ${CELL[s].label}`} className="block h-4" style={CELL[s].style} />
                ) : (
                  <span key={i} aria-hidden="true" className="block h-4" />
                ),
              )}
            </span>
          </div>
        ))}
      </div>

      <details className="note max-w-2xl text-sm">
        <summary className="tap cursor-pointer py-2 font-medium">View the numbers</summary>
        <table className="num mt-2 w-full text-left">
          <caption className="sr-only">Months by source for {name}</caption>
          <thead>
            <tr className="text-muted">
              <th scope="col" className="py-1 pr-3 font-medium">Source</th>
              <th scope="col" className="py-1 font-medium">Months</th>
            </tr>
          </thead>
          <tbody>
            {ORDER.map((s) => (
              <tr key={s} className="border-t border-border">
                <th scope="row" className="py-1 pr-3 font-normal">{SOURCE_LABEL[s]}</th>
                <td className="py-1">{c.counts[s]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-muted">Radar and photos define water a little differently, so months from radar alone are the least comparable with the rest.</p>
      </details>
    </div>
  );
}
