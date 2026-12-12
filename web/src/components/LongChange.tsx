import { longChange, type Verdict } from "@/lib/change";
import type { Row } from "@/lib/types";

const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const ANSWER: Record<Verdict, string> = {
  less: "Yes, less open water",
  more: "No, more open water",
  similar: "About the same",
  mixed: "No consistent change",
  unknown: "Too few months to say",
};

/** Then against recently, month by month, with the answer's weak point stated beside it. */
export function LongChange({ rows, name }: { rows: Row[]; name: string }) {
  const c = longChange(rows);
  if (!c) return <p className="text-sm" data-testid="change">The record is not long enough to compare two separate three-year periods.</p>;
  const top = Math.max(1, ...c.months.flatMap((m) => [m.early ?? 0, m.recent ?? 0]));
  const pct = (v: number) => (v / top) * 100;
  const robust = c.verdict === c.verdictWithoutFlagged;
  const headline = robust ? ANSWER[c.verdict] : "It depends on the doubtful months";
  const fmt = (v: number | null) => (v === null ? "n/a" : v.toFixed(1));

  return (
    <div className="space-y-4" data-testid="change">
      <div className="max-w-2xl space-y-1" data-testid="change-answer">
        <p className="text-lg font-semibold">{headline}.</p>
        <p>
          A typical month had {c.typicalEarly.toFixed(0)} ha of open water in {c.earlyYears} and {c.typicalRecent.toFixed(0)} ha in {c.recentYears}.
        </p>
        <p className="text-sm text-muted">
          {robust
            ? "The answer is the same with the months to double-check left out."
            : `With every month: ${ANSWER[c.verdict].toLowerCase()}. With the months to double-check left out: ${ANSWER[c.verdictWithoutFlagged].toLowerCase()}. So treat neither as settled.`}
        </p>
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted" aria-label="Key">
        <li><span aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-full border-2 align-middle" style={{ borderColor: "var(--fg)" }} />{c.earlyYears}</li>
        <li><span aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-full align-middle" style={{ background: "var(--accent)" }} />{c.recentYears}</li>
      </ul>
      <ol className="max-w-2xl space-y-1" aria-label={`Typical open water for ${name} in each calendar month, then and recently`}>
        {c.months.map((m) => (
          <li key={m.month} data-testid="change-row" className="num grid grid-cols-[2.5rem_1fr_6.5rem] items-center gap-x-3 text-sm">
            <span aria-hidden="true">{FULL[m.month - 1].slice(0, 3)}</span>
            <span aria-hidden="true" className="relative mx-1.5 block h-5">
              <span className="absolute inset-x-0 top-1/2 h-px" style={{ background: "var(--border)" }} />
              {m.early !== null && m.recent !== null ? (
                <span className="absolute top-1/2 h-1 -translate-y-1/2" style={{ left: `${pct(Math.min(m.early, m.recent))}%`, width: `${pct(Math.abs(m.recent - m.early))}%`, background: "var(--muted)" }} />
              ) : null}
              {m.early !== null ? <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" style={{ left: `${pct(m.early)}%`, borderColor: "var(--fg)", background: "var(--bg)" }} /> : null}
              {m.recent !== null ? <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${pct(m.recent)}%`, background: "var(--accent)" }} /> : null}
            </span>
            <span aria-hidden="true" className="text-right">{fmt(m.early)} → {fmt(m.recent)}</span>
            <span className="sr-only">{FULL[m.month - 1]}: {fmt(m.early)} hectares then, {fmt(m.recent)} recently</span>
          </li>
        ))}
      </ol>

      <p className="max-w-2xl text-sm text-muted">
        These are two three-year snapshots, not a trend line, and they say nothing about why.
        {c.rainEarly !== null && c.rainRecent !== null ? ` Regional rain averaged ${Math.round(c.rainEarly)} mm a year in the first period and ${Math.round(c.rainRecent)} mm in the second.` : ""}
        {" "}Open water leaves out lake surface covered by plants.
      </p>

      <details className="note max-w-2xl text-sm">
        <summary className="tap cursor-pointer py-2 font-medium">View the numbers</summary>
        <table className="num mt-2 w-full text-left">
          <caption className="sr-only">Typical open water by calendar month for {name}, in hectares</caption>
          <thead>
            <tr className="text-muted">
              <th scope="col" className="py-1 pr-3 font-medium">Month</th>
              <th scope="col" className="py-1 pr-3 font-medium">{c.earlyYears}</th>
              <th scope="col" className="py-1 font-medium">{c.recentYears}</th>
            </tr>
          </thead>
          <tbody>
            {c.months.map((m) => (
              <tr key={m.month} className="border-t border-border">
                <th scope="row" className="py-1 pr-3 font-normal">{FULL[m.month - 1]}</th>
                <td className="py-1 pr-3">{fmt(m.early)}</td>
                <td className="py-1">{fmt(m.recent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-muted">
          Each figure is the median of up to three years. &quot;Less&quot; or &quot;more&quot; needs three quarters of calendar months to move by at least 10%.
        </p>
      </details>
    </div>
  );
}
