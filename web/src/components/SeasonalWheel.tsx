"use client";

import { useMemo, useState } from "react";
import { hasExtent } from "@/lib/data";
import type { Row } from "@/lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const C = 250, R = 190;

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

interface Spoke { n: number; med: number | null; lo: number | null; hi: number | null }

/**
 * The year as a wheel: January at the top, one spoke per calendar month. The shaded band is the lowest to highest open
 * water ever measured in that month, the line is the typical (median) month, and any single year can be laid over it.
 * Months with no usable scene are gaps in the year's line, not zeros. The table below carries every number, with how
 * many years each month's band rests on.
 */
export function SeasonalWheel({ rows, name }: { rows: Row[]; name: string }) {
  const years = useMemo(() => Array.from(new Set(rows.map((r) => r.month.slice(0, 4)))), [rows]);
  const [year, setYear] = useState("");

  const { spokes, top, byYear } = useMemo(() => {
    const buckets: number[][] = Array.from({ length: 12 }, () => []);
    const by = new Map<string, (number | null)[]>();
    for (const r of rows) {
      const m = Number(r.month.slice(5, 7)) - 1;
      const y = r.month.slice(0, 4);
      if (!by.has(y)) by.set(y, Array(12).fill(null));
      if (hasExtent(r) && r.area_ha !== null) {
        buckets[m].push(r.area_ha);
        by.get(y)![m] = r.area_ha;
      }
    }
    const sp: Spoke[] = buckets.map((v) => ({
      n: v.length,
      med: v.length ? median(v) : null,
      lo: v.length ? Math.min(...v) : null,
      hi: v.length ? Math.max(...v) : null,
    }));
    const mx = Math.max(1, ...sp.map((s) => s.hi ?? 0));
    const nice = Math.pow(10, Math.floor(Math.log10(mx)));
    const top = Math.ceil(mx / nice) * nice;
    return { spokes: sp, top, byYear: by };
  }, [rows]);

  const pt = (m: number, v: number): [number, number] => {
    const a = (m / 12) * 2 * Math.PI - Math.PI / 2;
    const r = (v / top) * R;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  };
  const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const all = spokes.every((s) => s.med !== null);
  const band = all
    ? "M" + spokes.map((s, m) => fmt(pt(m, s.hi!))).join("L") + "Z M" + spokes.map((s, m) => fmt(pt(m, s.lo!))).reverse().join("L") + "Z"
    : "";
  const medPath = all ? "M" + spokes.map((s, m) => fmt(pt(m, s.med!))).join("L") + "Z" : "";
  const yr = year ? byYear.get(year) ?? [] : [];
  // A year's line is broken wherever a month has no usable scene.
  const yrPath = yr
    .map((v, m) => (v === null ? null : { m, p: fmt(pt(m, v)) }))
    .reduce<string[]>((acc, cur, i, arr) => {
      if (!cur) return acc;
      acc.push(`${i === 0 || !arr[i - 1] ? "M" : "L"}${cur.p}`);
      return acc;
    }, [])
    .join("") + (yr[0] != null && yr[11] != null ? `L${fmt(pt(0, yr[0]))}` : ""); // December joins back to January

  const ranked = spokes.map((s, m) => ({ m, med: s.med })).filter((s): s is { m: number; med: number } => s.med !== null);
  const peak = ranked.length ? ranked.reduce((a, b) => (b.med > a.med ? b : a)) : null;
  const low = ranked.length ? ranked.reduce((a, b) => (b.med < a.med ? b : a)) : null;
  const rings = [0.25, 0.5, 0.75, 1];

  return (
    <div className="space-y-4" data-testid="wheel">
      <p className="max-w-2xl" data-testid="wheel-summary">
        {peak && low
          ? `Across the record, ${name} is typically fullest in ${FULL[peak.m]} (median ${peak.med.toFixed(1)} ha) and lowest in ${FULL[low.m]} (median ${low.med.toFixed(1)} ha).`
          : "Not enough months with a usable scene to describe a typical year."}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="wh-year" className="block text-sm text-muted">Lay a year over it</label>
          <select id="wh-year" value={year} onChange={(e) => setYear(e.target.value)} className="tap rounded-md border border-border bg-surface px-3 text-base">
            <option value="">None</option>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <svg viewBox="0 0 500 500" role="img" aria-label={`${name}: a wheel of the year showing the lowest, typical and highest open water for each calendar month${year ? `, with ${year} laid over it` : ""}. The table below gives every number.`} className="mx-auto block h-auto w-full max-w-[34rem]">
        {rings.map((f) => (
          <g key={f}>
            <circle cx={C} cy={C} r={R * f} fill="none" stroke="var(--border)" strokeWidth="1" />
            <text x={C + 4} y={C - R * f - 3} fontSize="11" fill="var(--muted)" className="num">{Math.round(top * f)} ha</text>
          </g>
        ))}
        {MONTHS.map((m, i) => {
          const [x, y] = pt(i, top);
          const [lx, ly] = pt(i, top * 1.13);
          return (
            <g key={m}>
              <line x1={C} y1={C} x2={x} y2={y} stroke="var(--border)" strokeWidth="1" />
              <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="13" fill="var(--fg)">{m}</text>
            </g>
          );
        })}
        {band ? <path d={band} fillRule="evenodd" fill="var(--optical)" fillOpacity="0.22" stroke="var(--optical)" strokeOpacity="0.5" strokeWidth="1" /> : null}
        {medPath ? <path d={medPath} fill="none" stroke="var(--fg)" strokeWidth="2.5" strokeLinejoin="round" /> : null}
        {yrPath ? <path d={yrPath} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /> : null}
        {yr.map((v, m) => {
          if (v === null) return null;
          const [x, y] = pt(m, v);
          return <circle key={m} cx={x} cy={y} r="4" fill="var(--accent)" />;
        })}
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-muted" aria-label="Key">
        <li><span aria-hidden="true" className="mr-1.5 inline-block h-3 w-5 rounded-sm" style={{ background: "var(--optical)", opacity: 0.35 }} />Lowest to highest ever measured</li>
        <li><span aria-hidden="true" className="mr-1.5 inline-block h-0.5 w-5 align-middle" style={{ background: "var(--fg)" }} />Typical (median)</li>
        {year ? <li><span aria-hidden="true" className="mr-1.5 inline-block h-0.5 w-5 align-middle" style={{ background: "var(--accent)" }} />{year}; gaps are months with no usable scene</li> : null}
      </ul>
      <details className="rounded-md border border-border p-3">
        <summary className="tap cursor-pointer font-medium">View the wheel as a table</summary>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Wheel table (scrolls sideways on small screens)">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <caption className="sr-only">Open water by calendar month, in hectares</caption>
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-1 pr-3 font-medium">Month</th>
                <th scope="col" className="py-1 pr-3 font-medium">Lowest</th>
                <th scope="col" className="py-1 pr-3 font-medium">Typical</th>
                <th scope="col" className="py-1 pr-3 font-medium">Highest</th>
                <th scope="col" className="py-1 pr-3 font-medium">Years</th>
                {year ? <th scope="col" className="py-1 font-medium">{year}</th> : null}
              </tr>
            </thead>
            <tbody>
              {spokes.map((s, m) => (
                <tr key={m} className="num border-t border-border">
                  <th scope="row" className="py-1 pr-3 font-normal">{FULL[m]}</th>
                  <td className="py-1 pr-3">{s.lo?.toFixed(1) ?? "n/a"}</td>
                  <td className="py-1 pr-3">{s.med?.toFixed(1) ?? "n/a"}</td>
                  <td className="py-1 pr-3">{s.hi?.toFixed(1) ?? "n/a"}</td>
                  <td className="py-1 pr-3">{s.n}</td>
                  {year ? <td className="py-1">{yr[m] === null || yr[m] === undefined ? "no usable scene" : yr[m]!.toFixed(1)}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="max-w-2xl text-xs text-muted">
        Each month&apos;s band rests on at most one measurement per year, so with a decade of record it shows what has happened, not what is possible.
        Radar and optical months are mixed, and they define water slightly differently.
      </p>
    </div>
  );
}
