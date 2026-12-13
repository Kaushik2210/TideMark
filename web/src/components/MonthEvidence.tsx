"use client";

import { useEffect, useState } from "react";
import { formatMonth, hasExtent, withBase } from "@/lib/data";
import { monthEvidence, type Caution } from "@/lib/evidence";
import type { Row, SceneArchive } from "@/lib/types";

/** Which glossary entry explains each reason to be careful. */
const GLOSSARY: Record<Caution["id"], string> = {
  disagree: "disagree", haze: "haze", plants: "floating-mat", "radar-only": "radar", "one-pass": "radar", mixed: "fused", zero: "open-water",
};

type Box = [number, number, number, number];
type Ring = [number, number][];
interface Outline { month: string; rings: Ring[] | null }

/** One month's figure with its working shown: the sensors, the reasons to doubt it, and the photo it came from. */
export function MonthEvidence({ rows, archive, bbox, lakeId, name }: { rows: Row[]; archive: SceneArchive; bbox: Box; lakeId: string; name: string }) {
  const [i, setI] = useState(rows.length - 1);
  const [photo, setPhoto] = useState(false);
  const [outline, setOutline] = useState<Outline | null>(null);
  const row = rows[i];
  const { how, cautions } = monthEvidence(row);
  const scene = archive.months[row.month];
  const wantOutline = photo && Boolean(scene) && hasExtent(row) && row.area_ha > 0;

  // A link can ask for a month: /lakes/<id>/?check=YYYY-MM. Unknown values are ignored.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("check");
    const found = rows.findIndex((r) => r.month === asked);
    if (found < 0) return;
    const frame = requestAnimationFrame(() => setI(found));
    return () => cancelAnimationFrame(frame);
  }, [rows]);

  useEffect(() => {
    if (!wantOutline) return;
    let live = true;
    fetch(withBase(`/data/extents/${lakeId}/${row.month}.geojson`))
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((f: { geometry: { type: "Polygon" | "MultiPolygon"; coordinates: unknown } }) => {
        const polys = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[][];
        if (live) setOutline({ month: row.month, rings: polys.flat() });
      })
      .catch(() => { if (live) setOutline({ month: row.month, rings: null }); });
    return () => { live = false; };
  }, [wantOutline, lakeId, row.month]);

  // The photo is one image of the whole city; the viewBox crops it to this lake. Longitude is narrowed to keep shapes true.
  const [w, s, e, n] = bbox;
  const k = Math.cos((((s + n) / 2) * Math.PI) / 180);
  const X = (lon: number) => (lon - archive.bbox[0]) * k * 10000;
  const Y = (lat: number) => (archive.bbox[3] - lat) * 10000;
  const pad = Math.max(X(e) - X(w), Y(s) - Y(n)) * 0.12;
  const view = [X(w) - pad, Y(n) - pad, X(e) - X(w) + 2 * pad, Y(s) - Y(n) + 2 * pad];
  const rings = outline?.month === row.month ? outline.rings : undefined;
  const d = rings?.map((ring) => "M" + ring.map(([lon, lat]) => `${X(lon).toFixed(1)},${Y(lat).toFixed(1)}`).join("L") + "Z").join("") ?? "";
  const button = "tap rounded-md border border-border bg-surface px-3 text-base disabled:opacity-40";

  return (
    <div className="space-y-4" data-testid="evidence">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="ev-month" className="block text-sm text-muted">Month to check</label>
          <select id="ev-month" value={row.month} onChange={(ev) => setI(rows.findIndex((r) => r.month === ev.target.value))} className={button}>
            {[...rows].reverse().map((r) => <option key={r.month} value={r.month}>{formatMonth(r.month)}</option>)}
          </select>
        </div>
        <button type="button" className={button} onClick={() => setI(i - 1)} disabled={i === 0} aria-label="Earlier month">←</button>
        <button type="button" className={button} onClick={() => setI(i + 1)} disabled={i === rows.length - 1} aria-label="Later month">→</button>
      </div>

      <div aria-live="polite" className="max-w-2xl space-y-2">
        <p className="num text-lg font-semibold">
          {formatMonth(row.month)}: {hasExtent(row) ? `${row.area_ha.toFixed(1)} ha of open water, ±${(row.unc_ha ?? 0).toFixed(1)} ha` : "no figure"}
        </p>
        <p>{how}</p>
        {row.optical_ha !== null && row.radar_ha !== null ? (
          <p className="num text-sm text-muted">Camera reading {row.optical_ha.toFixed(1)} ha · radar reading {row.radar_ha.toFixed(1)} ha</p>
        ) : null}
      </div>

      <div data-testid="evidence-cautions" className="max-w-2xl">
        {cautions.length ? (
          <>
            <h3 className="font-semibold">Reasons to be careful</h3>
            <ul className="mt-2 space-y-2">
              {cautions.map((c) => (
                <li key={c.id} className="note text-sm"><strong>{c.title}.</strong> {c.text}{" "}
                  <a className="tap inline-flex items-center underline underline-offset-4" href={withBase(`/glossary/#${GLOSSARY[c.id]}`)}>What does this mean?<span className="sr-only"> ({c.title})</span></a>
                </li>
              ))}
            </ul>
          </>
        ) : hasExtent(row) ? (
          <p className="text-sm text-muted">Nothing in the data raises a warning for this month. That does not mean anyone has checked it on the ground.</p>
        ) : null}
      </div>

      {!scene ? (
        <p className="text-sm text-muted">There is no satellite photo for this month.</p>
      ) : !photo ? (
        <button type="button" className="chip chip-square tone-hot" onClick={() => setPhoto(true)}>Show the satellite photo</button>
      ) : (
        <figure className="max-w-2xl space-y-2">
          <svg viewBox={view.join(" ")} className="panel h-auto max-h-[28rem] w-full" role="img" aria-label={`Satellite photo of ${name} taken ${scene.date}${d ? ", with the water that was counted outlined" : ""}`}>
            <image href={withBase("/data/scenes/" + scene.file)} x={X(archive.bbox[0])} y={Y(archive.bbox[3])} width={X(archive.bbox[2]) - X(archive.bbox[0])} height={Y(archive.bbox[1]) - Y(archive.bbox[3])} preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
            {d ? (
              <g data-testid="evidence-outline">
                <path d={d} fill="none" stroke="#000" strokeWidth="4" vectorEffect="non-scaling-stroke" />
                <path d={d} fill="none" stroke="#ff4fd8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </g>
            ) : null}
          </svg>
          <figcaption className="text-sm text-muted">
            Sentinel-2 photo, {scene.date}{row.optical_date && row.optical_date !== scene.date ? ` (the figure uses the pass on ${row.optical_date}, so they are not the same moment)` : ""}.
            {d ? " The pink line is what was counted as open water." : rings === null ? " The water outline could not be loaded." : ""}
            {" "}Each pixel is roughly 50 m, so small details are lost. Contains modified Copernicus Sentinel data {scene.date.slice(0, 4)}.
          </figcaption>
        </figure>
      )}
    </div>
  );
}
