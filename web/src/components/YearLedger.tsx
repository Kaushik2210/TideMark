import { formatMonth } from "@/lib/data";
import { yearSummaries } from "@/lib/years";
import type { Row } from "@/lib/types";

/** Year-by-year ledger: average, peak and lowest month, with how many months each year rests on. */
export function YearLedger({ rows, name }: { rows: Row[]; name: string }) {
  const years = yearSummaries(rows);
  const top = Math.max(1, ...years.map((y) => y.peak?.area ?? 0));
  return (
    <div className="space-y-3" data-testid="ledger">
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Year by year table for ${name} (scrolls sideways on small screens)`}>
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Open water by calendar year for {name}, in hectares</caption>
          <thead>
            <tr className="text-muted">
              <th scope="col" className="py-1 pr-3 font-medium">Year</th>
              <th scope="col" className="py-1 pr-3 font-medium">Average</th>
              <th scope="col" className="py-1 pr-3 font-medium">Peak</th>
              <th scope="col" className="py-1 pr-3 font-medium">Lowest</th>
              <th scope="col" className="py-1 font-medium">Months measured</th>
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year} className="num border-t border-border" data-testid="ledger-row">
                <th scope="row" className="py-1.5 pr-3 font-normal">{y.year}</th>
                <td className="py-1.5 pr-3">
                  {y.mean === null ? "n/a" : (
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block h-2 rounded-sm" style={{ width: `${Math.max(2, (y.mean / top) * 90)}px`, background: "var(--optical)", opacity: y.partial ? 0.45 : 1 }} />
                      {y.mean.toFixed(1)} ha
                    </span>
                  )}
                </td>
                <td className="py-1.5 pr-3">{y.peak ? `${y.peak.area.toFixed(1)} ha, ${formatMonth(y.peak.month).split(" ")[0]}` : "n/a"}</td>
                <td className="py-1.5 pr-3">{y.low ? `${y.low.area.toFixed(1)} ha, ${formatMonth(y.low.month).split(" ")[0]}` : "n/a"}</td>
                <td className="py-1.5">
                  {y.measured} of {y.inRecord}
                  {y.partial ? <span className="ml-2 rounded border border-border px-1.5 text-xs text-muted">partial</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="max-w-2xl text-xs text-muted">
        A month with no usable scene is left out of the average, not counted as zero. A year marked partial has fewer than 9 measured months, so its average may lean on the wetter or drier half of the year and should not be compared directly with a full year. Radar and optical months are mixed.
      </p>
    </div>
  );
}
