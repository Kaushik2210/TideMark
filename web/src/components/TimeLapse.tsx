"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatMonth, getJson, hasExtent } from "@/lib/data";
import type { Row } from "@/lib/types";

type Ring = [number, number][];
interface Feat { geometry: { type: string; coordinates: unknown } | null }

function rings(f: Feat | null | undefined): Ring[] {
  const g = f?.geometry;
  if (!g) return [];
  if (g.type === "Polygon") return g.coordinates as Ring[];
  if (g.type === "MultiPolygon") return (g.coordinates as Ring[][]).flat();
  return [];
}

const SPEEDS = { Slow: 280, Normal: 130, Fast: 55 } as const;
const W = 1200, H = 800;
const SRC: Record<string, string> = { optical: "Sentinel-2 optical", fused: "optical + radar fused", radar: "Sentinel-1 radar", none: "no usable scene" };

/**
 * Plays a lake's real monthly open-water outlines in order, one frame per month, in one fixed frame. A month with no
 * usable scene is shown as exactly that (an empty frame with a label), never filled in from its neighbours. Nothing is
 * fetched or drawn until Play, Save or the scrubber is used. The same frames can be saved as a short WebM video where
 * the browser supports recording a canvas.
 */
export function TimeLapse({ rows, bbox, lakeId, name }: { rows: Row[]; bbox: [number, number, number, number]; lakeId: string; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const feats = useRef<Map<string, Feat | null>>(new Map());
  const [idx, setIdx] = useState(rows.length - 1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("Normal");
  const [load, setLoad] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const canRecord = useSyncExternalStore(
    () => () => {},
    () => typeof MediaRecorder !== "undefined" && "captureStream" in HTMLCanvasElement.prototype,
    () => false,
  );
  const idxRef = useRef(idx);
  useEffect(() => { idxRef.current = idx; }, [idx]);

  const geo = useMemo(() => {
    const [w, s, e, n] = bbox;
    const k = Math.cos(((s + n) / 2) * Math.PI / 180);
    const sx = (e - w) * k, sy = n - s;
    const scale = Math.min((W - 80) / sx, (H - 160) / sy);
    return { w, n, k, scale, ox: (W - sx * scale) / 2, oy: 100 + (H - 160 - sy * scale) / 2 };
  }, [bbox]);

  const draw = useCallback((cv: HTMLCanvasElement, i: number) => {
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    const col = (v: string, d: string) => css.getPropertyValue(v).trim() || d;
    const bg = col("--surface", "#fff"), fg = col("--fg", "#000"), muted = col("--muted", "#666");
    const row = rows[i];
    const water = row.source === "radar" ? col("--radar", "#fbbf24") : row.source === "fused" ? col("--fused", "#34d399") : col("--optical", "#38bdf8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = fg;
    ctx.font = "600 56px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(formatMonth(row.month), 40, 74);
    ctx.font = "28px system-ui, sans-serif";
    ctx.fillStyle = muted;
    ctx.textAlign = "right";
    ctx.fillText(hasExtent(row) ? `${row.area_ha?.toFixed(1)} ha · ${SRC[row.source]}` : "no usable scene this month", W - 40, 70);
    ctx.textAlign = "left";
    ctx.fillText(`${name}: open-water outline. Satellite estimate, not a survey.`, 40, H - 24);
    if (hasExtent(row)) {
      const f = feats.current.get(row.month);
      ctx.fillStyle = water;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (const r of rings(f)) {
        r.forEach(([x, y], j) => {
          const px = geo.ox + (x - geo.w) * geo.k * geo.scale, py = geo.oy + (geo.n - y) * geo.scale;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath();
      }
      ctx.fill("evenodd");
      ctx.globalAlpha = 1;
    }
  }, [rows, geo, name]);

  // Fetch every month's outline once, on first use, and say how far along it is.
  const ensure = useCallback(async () => {
    if (load === "ready") return true;
    setLoad("loading");
    try {
      const todo = rows.filter(hasExtent).filter((r) => !feats.current.has(r.month));
      let done = 0;
      let missing = 0;
      const queue = [...todo];
      await Promise.all(Array.from({ length: 6 }, async () => {
        for (let r = queue.shift(); r; r = queue.shift()) {
          try {
            feats.current.set(r.month, await getJson<Feat>(`/data/extents/${lakeId}/${r.month}.geojson`));
          } catch {
            feats.current.set(r.month, null); // a month whose outline file is absent is drawn empty, and said so below
            missing++;
          }
          done++;
          setMsg(`Loading outlines… ${done} of ${todo.length}`);
        }
      }));
      setMsg(missing ? `${missing} month${missing > 1 ? "s have" : " has"} a recorded area but no outline file, so ${missing > 1 ? "they are" : "it is"} drawn empty.` : "");
      setLoad("ready");
      return true;
    } catch {
      setLoad("error");
      setMsg("Some outlines could not be loaded. Try again.");
      return false;
    }
  }, [load, rows, lakeId]);

  useEffect(() => { if (load === "ready" && canvas.current) draw(canvas.current, idx); }, [load, idx, draw]);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      if (idxRef.current >= rows.length - 1) setPlaying(false);
      else setIdx(idxRef.current + 1);
    }, SPEEDS[speed]);
    return () => clearInterval(t);
  }, [playing, speed, rows.length]);

  const play = async () => {
    if (playing) { setPlaying(false); return; }
    if (!(await ensure())) return;
    if (idx >= rows.length - 1) setIdx(0);
    setPlaying(true);
  };

  const scrub = async (v: number) => {
    setPlaying(false);
    setIdx(v);
    await ensure();
  };

  const save = async () => {
    if (!canvas.current || !(await ensure())) return;
    setPlaying(false);
    setSaving(true);
    setMsg("Recording…");
    try {
      const cv = canvas.current;
      const type = ["video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const rec = new MediaRecorder(cv.captureStream(30), type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise<void>((res) => { rec.onstop = () => res(); });
      rec.start();
      for (let i = 0; i < rows.length; i++) {
        draw(cv, i);
        await new Promise((r) => setTimeout(r, SPEEDS.Fast));
      }
      await new Promise((r) => setTimeout(r, 400));
      rec.stop();
      await stopped;
      const url = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `tidemark-${lakeId}-timelapse.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setMsg("Saved as a WebM video.");
      draw(cv, idx);
    } catch {
      setMsg("This browser could not record the video.");
    } finally {
      setSaving(false);
    }
  };

  const row = rows[idx];
  return (
    <div className="space-y-3" data-testid="timelapse">
      <div className="relative overflow-hidden rounded-lg border border-border bg-surface">
        <canvas ref={canvas} width={W} height={H} role="img" aria-label={`${name} open-water outline for ${formatMonth(row.month)}`} className="block w-full" />
        {load === "idle" ? (
          <div className="absolute inset-0 grid place-items-center bg-surface/80 px-4 text-center text-sm text-muted">
            Press Play to load the monthly outlines and watch {rows.length} months go by.
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" onClick={play} disabled={saving} className="tap min-w-24 rounded-md bg-accent px-5 font-medium text-bg disabled:opacity-60">
          {playing ? "Pause" : "Play"}
        </button>
        <div>
          <label htmlFor="tl-speed" className="block text-sm text-muted">Speed</label>
          <select id="tl-speed" value={speed} onChange={(e) => setSpeed(e.target.value as keyof typeof SPEEDS)} className="tap rounded-md border border-border bg-surface px-3 text-base">
            {Object.keys(SPEEDS).map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {canRecord ? (
          <button type="button" onClick={save} disabled={saving} className="tap rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2 disabled:opacity-60">
            {saving ? "Recording…" : "Save as video (WebM)"}
          </button>
        ) : null}
      </div>
      <div>
        <label htmlFor="tl-pos" className="block text-sm text-muted">Month: {formatMonth(row.month)}</label>
        <input id="tl-pos" type="range" min={0} max={rows.length - 1} value={idx} onChange={(e) => scrub(Number(e.target.value))} aria-valuetext={formatMonth(row.month)} className="tap w-full accent-[var(--accent)]" />
      </div>
      <p role="status" className="min-h-5 text-sm text-muted" data-testid="timelapse-status">{msg}</p>
      <p className="max-w-2xl text-xs text-muted">
        One frame per month, same scale throughout. Months with no usable scene stay empty rather than being filled from their neighbours,
        and colour shows the sensor (blue optical, green fused, amber radar), which define water slightly differently.
        {canRecord ? "" : " Saving as video is not available in this browser."}
      </p>
    </div>
  );
}
