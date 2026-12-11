import Link from "next/link";
import { formatMonth, hasExtent } from "@/lib/data";
import { headlineWarning } from "@/lib/evidence";
import type { Row } from "@/lib/types";

/** Every month whose figure the data itself gives reason to doubt, so they can be checked before being quoted. */
export function DoubtfulMonths({ lakes }: { lakes: { id: string; name: string; rows: Row[] }[] }) {
  return (
    <div className="space-y-3" data-testid="checklist">
      <p className="max-w-2xl text-sm text-muted">
        In these months the camera and radar readings are far apart, or the photo used for the figure was hazy. The figures stay in
        the downloads; check one against its photo before quoting it. A month not listed here has not been verified, it just
        raised neither flag.
      </p>
      {lakes.map((lake) => {
        const found = [...lake.rows].reverse().flatMap((r) => {
          const warning = headlineWarning(r);
          return warning && hasExtent(r) ? [{ r, warning }] : [];
        });
        const measured = lake.rows.filter(hasExtent).length;
        return (
          <details key={lake.id} className="note text-sm" data-lake={lake.id}>
            <summary className="tap cursor-pointer py-2 font-medium">
              {lake.name}: {found.length} of {measured} measured months
            </summary>
            <div className="mt-2 max-h-96 overflow-auto" tabIndex={0} role="region" aria-label={`Months to double-check for ${lake.name}`}>
              <table className="num w-full text-left">
                <caption className="sr-only">Months to double-check for {lake.name}</caption>
                <thead>
                  <tr className="text-muted">
                    <th scope="col" className="py-1 pr-3 font-medium">Month</th>
                    <th scope="col" className="py-1 pr-3 font-medium">Figure</th>
                    <th scope="col" className="py-1 font-medium">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {found.map(({ r, warning }) => (
                    <tr key={r.month} className="border-t border-border">
                      <th scope="row" className="py-1 pr-3 font-normal">
                        <Link className="tap inline-flex items-center underline" href={`/lakes/${lake.id}/?check=${r.month}#evidence-h`}>{formatMonth(r.month)}</Link>
                      </th>
                      <td className="py-1 pr-3">{r.area_ha!.toFixed(1)} ha</td>
                      <td className="py-1">{warning.short}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        );
      })}
    </div>
  );
}
