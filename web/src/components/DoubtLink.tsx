import Link from "next/link";
import { headlineWarning } from "@/lib/evidence";
import type { Row } from "@/lib/types";

/** "Caution: ..." for a doubtful month, linking to its evidence. Renders nothing for an ordinary month. */
export function DoubtLink({ row, lakeId, testId }: { row: Row | undefined; lakeId: string; testId: string }) {
  const warning = row ? headlineWarning(row) : null;
  if (!row || !warning) return null;
  return (
    <span data-testid={testId}>
      <Link className="tap inline-flex items-center text-sm font-semibold underline decoration-2 underline-offset-4" href={`/lakes/${lakeId}/?check=${row.month}#evidence-h`}>
        Caution: {warning.short}
      </Link>
    </span>
  );
}
