import Link from "next/link";
import { lakeRecords } from "@/lib/records";
import type { Row } from "@/lib/types";

/** Plain-language records for one lake. Every card says what it rests on; month records link to that month. */
export function LakeRecords({ rows, name }: { rows: Row[]; name: string }) {
  const recs = lakeRecords(rows);
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={`Records for ${name}`} data-testid="records">
      {recs.map((r) => (
        <li key={r.id} className="space-y-1 rounded-lg border border-border bg-surface p-4" data-testid="record">
          <p className="text-sm text-muted">{r.title}</p>
          <p className="num font-serif text-3xl font-semibold">{r.value}</p>
          <p className="text-sm">{r.note}</p>
          {r.month ? (
            <p className="text-sm">
              <Link className="underline underline-offset-4" href={`/moment/#${r.month}`}>See every lake that month</Link>
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
