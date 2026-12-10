import { sensorAgreement } from "@/lib/agreement";
import { formatMonth } from "@/lib/data";
import type { Row } from "@/lib/types";

const S = 420;
const M = { l: 52, r: 14, t: 14, b: 46 };

/** Radar area against optical area for the same lake-month. A dot on the dashed line means they agreed exactly. */
export function SensorAgreement({ rows, name }: { rows: Row[]; name: string }) {
  const { pairs, medianDiff, medianGap, radarHigher, lean } = sensorAgreement(rows);
  if (medianGap === null || medianDiff === null) {
    return <p className="text-sm" data-testid="agreement">No month has both a clear optical view and a radar reading, so the two cannot be compared yet.</p>;
  }
  const n = pairs.length;
  const biggest = Math.max(...pairs.flatMap((p) => [p.optical, p.radar]));
  const step = biggest > 100 ? 50 : biggest > 40 ? 20 : 10;
  const max = Math.max(step, Math.ceil(biggest / step) * step);
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const inner = S - M.l - M.r;
  const innerY = S - M.t - M.b;
  const x = (v: number) => M.l + (v / max) * inner;
  const y = (v: number) => S - M.b - (v / max) * innerY;
  const leanText =
    lean === "higher" ? `Radar reads more water than optical in ${radarHigher} of those months, so a switch to radar can look like a small rise that did not happen.`
    : lean === "lower" ? `Radar reads more water than optical in only ${radarHigher} of those months, so a switch to radar can look like a small fall that did not happen.`
    : lean === "neither" ? `Radar reads higher in ${radarHigher} of those months, so neither sensor is consistently above the other.`
    : "That is too few months to say whether one sensor reads higher.";
  const summary = `In ${n} months when both had a reading, radar and optical typically differ by ${medianGap.toFixed(1)} ha.`;

  return (
    <figure className="space-y-3" data-testid="agreement">
      <figcaption className="max-w-3xl">
        <p className="font-medium" data-testid="agreement-summary">{summary}</p>
        <p className="mt-1 text-sm text-muted">{leanText}</p>
      </figcaption>
      <div className="panel max-w-md p-2">
        <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full" role="img" aria-label={`Scatter plot for ${name}: radar area against optical area, one dot per month. ${summary} ${leanText}`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={M.t} y2={S - M.b} stroke="var(--border)" />
              <line x1={M.l} x2={S - M.r} y1={y(t)} y2={y(t)} stroke="var(--border)" />
              <text x={x(t)} y={S - M.b + 16} textAnchor="middle" fontSize="12" fill="var(--muted)" className="num">{t}</text>
              <text x={M.l - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--muted)" className="num">{t}</text>
            </g>
          ))}
          <line x1={x(0)} y1={y(0)} x2={x(max)} y2={y(max)} stroke="var(--fg)" strokeWidth="1.5" strokeDasharray="6 5" />
          {pairs.map((p) => (
            <circle key={p.month} data-testid="agreement-dot" cx={x(p.optical)} cy={y(p.radar)} r="4" fill="var(--accent)" fillOpacity="0.6" stroke="var(--accent)">
              <title>{`${formatMonth(p.month)}: optical ${p.optical.toFixed(1)} ha, radar ${p.radar.toFixed(1)} ha`}</title>
            </circle>
          ))}
          <text x={M.l + inner / 2} y={S - 8} textAnchor="middle" fontSize="13" fill="var(--fg)">Optical (Sentinel-2), ha</text>
          <text transform={`translate(14 ${M.t + innerY / 2}) rotate(-90)`} textAnchor="middle" fontSize="13" fill="var(--fg)">Radar (Sentinel-1), ha</text>
        </svg>
      </div>
      <p className="max-w-2xl text-sm text-muted">
        Each dot is one month. On the dashed line the two agreed; above it radar saw more water. Only months where optical saw the
        whole lake without haze are shown. The two satellites pass on different days, so some of each gap is the lake itself
        changing. Agreement does not prove either one is right.
      </p>
      <details className="note max-w-2xl text-sm">
        <summary className="tap cursor-pointer py-2 font-medium">View the months</summary>
        <div className="mt-2 max-h-72 overflow-auto" tabIndex={0} role="region" aria-label={`Optical and radar area by month for ${name}`}>
          <table className="num w-full text-left">
            <caption className="sr-only">Optical and radar open-water area for the same month, in hectares</caption>
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-1 pr-3 font-medium">Month</th>
                <th scope="col" className="py-1 pr-3 font-medium">Optical</th>
                <th scope="col" className="py-1 pr-3 font-medium">Radar</th>
                <th scope="col" className="py-1 font-medium">Radar minus optical</th>
              </tr>
            </thead>
            <tbody>
              {[...pairs].reverse().map((p) => (
                <tr key={p.month} className="border-t border-border">
                  <th scope="row" className="py-1 pr-3 font-normal">{formatMonth(p.month)}</th>
                  <td className="py-1 pr-3">{p.optical.toFixed(1)}</td>
                  <td className="py-1 pr-3">{p.radar.toFixed(1)}</td>
                  <td className="py-1">{p.radar >= p.optical ? "+" : "−"}{Math.abs(p.radar - p.optical).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
