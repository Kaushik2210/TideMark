"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { describeAnomaly, monthlyAnomalies } from "@/lib/anomaly";
import { formatMonth, hasExtent, loadOutline } from "@/lib/data";
import type { Row } from "@/lib/types";
import { ShareButton } from "./ShareButton";

interface L { id: string; name: string; bbox: [number, number, number, number] }
type Ring = [number, number][];
interface Feat { geometry: { type: string; coordinates: unknown } | null }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function rings(f: Feat | null): Ring[] {
  const g = f?.geometry;
  if (!g) return [];
  if (g.type === "Polygon") return g.coordinates as Ring[];
  if (g.type === "MultiPolygon") return (g.coordinates as Ring[][]).flat();
  return [];
}

function Outline({ lake, month, row }: { lake: L; month: string; row: Row | undefined }) {
  const [feat, setFeat] = useState<Feat | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    (hasExtent(row) ? loadOutline<Feat>(lake.id, row) : Promise.resolve(null))
      .then((f) => { if (live) setFeat(f); })
      .catch(() => { if (live) setFeat(null); });
    return () => { live = false; };
  }, [lake.id, row]);
  const [w, s, e, n] = lake.bbox;
  const k = Math.cos(((s + n) / 2) * Math.PI / 180);
  const sx = (e - w) * k, sy = n - s;
  const sc = Math.min(260 / sx, 160 / sy);
  const ox = (300 - sx * sc) / 2, oy = (200 - sy * sc) / 2;
  const d = rings(feat ?? null)
    .map((r) => "M" + r.map(([x, y]) => `${(ox + (x - w) * k * sc).toFixed(1)},${(oy + (n - y) * sc).toFixed(1)}`).join("L") + "Z")
    .join("");
  return (
    <svg
      viewBox="0 0 300 200"
      role="img"
      aria-label={d ? `${lake.name} open-water outline, ${formatMonth(month)}` : `${lake.name}: no outline for ${formatMonth(month)}`}
      className="block h-auto w-full rounded-md bg-bg"
    >
      {d ? (
        <path d={d} fill="var(--optical)" fillOpacity="0.9" fillRule="evenodd" />
      ) : (
        <text x="150" y="104" textAnchor="middle" fill="var(--muted)" fontSize="14">{feat === undefined ? "Loading…" : row?.area_ha === 0 ? "No open water mapped (0 ha)" : "No outline for this month"}</text>
      )}
    </svg>
  );
}

/**
 * Pick a month, see each lake as the record has it then: area, sensor, how usual it was for that time of year, and
 * how it compares with the latest month. Months with no usable scene say so. The chosen month lives in the URL hash
 * so a link shows the same moment to whoever opens it.
 */
export function MomentPicker({ lakes, series }: { lakes: L[]; series: Record<string, Row[]> }) {
  const all = useMemo(() => series[lakes[0].id].map((r) => r.month), [lakes, series]);
  const first = all[0], last = all[all.length - 1];
  const years = useMemo(() => Array.from(new Set(all.map((m) => m.slice(0, 4)))), [all]);
  const [month, setMonth] = useState(last);
  const anomalies = useMemo(() => Object.fromEntries(lakes.map((l) => [l.id, monthlyAnomalies(series[l.id])])), [lakes, series]);

  useEffect(() => {
    const h = window.location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (/^\d{4}-\d{2}$/.test(h) && h >= first && h <= last) setMonth(h);
  }, [first, last]);

  const choose = (m: string) => {
    const c = m < first ? first : m > last ? last : m;
    setMonth(c);
    window.history.replaceState(null, "", "#" + c);
  };
  const y = month.slice(0, 4);
  const mo = Number(month.slice(5, 7));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="mo-m" className="block text-sm text-muted">Month</label>
          <select id="mo-m" value={mo} onChange={(e) => choose(`${y}-${String(e.target.value).padStart(2, "0")}`)} className="tap rounded-md border border-border bg-surface px-3 text-base">
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="mo-y" className="block text-sm text-muted">Year</label>
          <select id="mo-y" value={y} onChange={(e) => choose(`${e.target.value}-${String(mo).padStart(2, "0")}`)} className="tap rounded-md border border-border bg-surface px-3 text-base">
            {years.map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
        <ShareButton title={`The lakes in ${formatMonth(month)} | Tidemark`} text={`Bengaluru's lakes in ${formatMonth(month)}, from satellite data.`} />
      </div>
      <p className="text-sm text-muted" aria-live="polite" data-testid="moment-title">
        Showing {formatMonth(month)}. The record runs {formatMonth(first)} to {formatMonth(last)}.
      </p>

      <ul className="grid gap-4 md:grid-cols-3">
        {lakes.map((l) => {
          const rows = series[l.id];
          const i = rows.findIndex((r) => r.month === month);
          const r = rows[i];
          const now = rows[rows.length - 1];
          const a = anomalies[l.id][i];
          const u = r && now ? Math.hypot(r.unc_ha ?? 0, now.unc_ha ?? 0) : 0;
          const diff = hasExtent(r) && hasExtent(now) ? (now.area_ha ?? 0) - (r.area_ha ?? 0) : null;
          return (
            <li key={l.id} className="space-y-3 rounded-lg border border-border bg-surface p-4" data-testid="moment-card">
              <h2 className="font-serif text-xl font-semibold">
                <Link className="underline-offset-4 hover:underline" href={`/lakes/${l.id}/`}>{l.name}</Link>
              </h2>
              <Outline key={month} lake={l} month={month} row={r} />
              {hasExtent(r) ? (
                <div className="space-y-1 text-sm">
                  <p className="num text-2xl font-semibold">
                    {r.area_ha?.toFixed(1)} ha <span className="text-base font-normal text-muted">±{(r.unc_ha ?? 0).toFixed(1)}</span>
                  </p>
                  <p className="text-muted">{{ optical: "Sentinel-2 optical", fused: "optical + radar fused", radar: "Sentinel-1 radar", none: "" }[r.source]}</p>
                  {a.z !== null ? <p>{describeAnomaly(a.z)} for {MONTHS[mo - 1]}{a.medianHa !== null ? ` (typical ${a.medianHa.toFixed(1)} ha)` : ""}.</p> : null}
                  {diff !== null && month !== last ? (
                    <p>
                      {Math.abs(diff) <= u
                        ? `Latest month (${formatMonth(last)}): about the same, within the ±${u.toFixed(1)} ha uncertainty.`
                        : `Latest month (${formatMonth(last)}): ${diff > 0 ? "up" : "down"} ${Math.abs(diff).toFixed(1)} ha since then.`}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm">No usable optical or radar scene for this lake in {formatMonth(month)}, so the record has no figure for it. That is not the same as dry.</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
