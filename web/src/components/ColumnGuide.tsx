import { COLUMNS } from "@/lib/columns";

/** What each column of the monthly CSV means, with its caveat. */
export function ColumnGuide() {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="CSV columns (scrolls sideways on small screens)" data-testid="columns">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">Columns in the monthly CSV files</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-1 pr-3 font-medium">Column</th>
            <th scope="col" className="py-1 pr-3 font-medium">Unit</th>
            <th scope="col" className="py-1 font-medium">Meaning</th>
          </tr>
        </thead>
        <tbody>
          {COLUMNS.map((c) => (
            <tr key={c.name} className="border-t border-border align-top" data-testid="column-row">
              <th scope="row" className="py-1.5 pr-3 font-normal"><code>{c.name}</code></th>
              <td className="py-1.5 pr-3">{c.unit}</td>
              <td className="py-1.5">
                {c.meaning}
                {c.caveat ? <span className="block text-muted">{c.caveat}</span> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
