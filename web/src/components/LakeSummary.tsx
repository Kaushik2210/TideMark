import { lakeSummary } from "@/lib/summary";
import type { Row } from "@/lib/types";
import { CopyBlock } from "./CopyBlock";

/** The page in a few sentences, with a copy button for the same words. */
export function LakeSummary({ rows, name }: { rows: Row[]; name: string }) {
  const sentences = lakeSummary(name, rows);
  return (
    <div className="space-y-4" data-testid="summary">
      <ul className="max-w-2xl list-disc space-y-1.5 pl-5">
        {sentences.map((s) => <li key={s}>{s}</li>)}
      </ul>
      <CopyBlock label="Summary to copy" text={sentences.join(" ")} />
    </div>
  );
}
