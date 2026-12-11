"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { SceneStrip } from "./SceneStrip";
import { DoubtLink } from "./DoubtLink";
import { headlineWarning } from "@/lib/evidence";
import { SatelliteCredit } from "./SatelliteCredit";
import { CompareView } from "./CompareView";
import { LakeMap, type BaseMode, type FlyTo, type GhostProps } from "./LakeMap";
import { SourceLegend, SourceMark } from "./SourceMark";
import { TimeSlider } from "./TimeSlider";
import { BBMP_LOCATIONS_SOURCE, byMonth, fmtHa, formatMonth, hasExtent, loadLakes, loadSeries, loadValidation, monthRange, withBase } from "@/lib/data";
import { AnimatedNumber } from "./AnimatedNumber";
import { MiniTrend } from "./MiniTrend";
import { MOTION_OK, registerGsap } from "@/lib/motion";
import { ShareButton } from "./ShareButton";
import type { CityLake, SceneArchive, LakeIndex, Row, Validation } from "@/lib/types";

interface GhostFeature {
  properties: GhostProps & { worldcover_2021_builtup_frac?: number | null };
  geometry: { coordinates: [number, number] };
}


interface Loaded {
  lakes: LakeIndex[];
  series: Record<string, Row[]>;
  months: string[];
  start: number;
  cmpA: string;
  cmpB: string;
}

async function loadAll(): Promise<Loaded> {
  const lakes = await loadLakes();
  const all = await Promise.all(lakes.map((l) => loadSeries(l.id)));
  const series = Object.fromEntries(lakes.map((l, i) => [l.id, all[i]]));
  const months = monthRange(lakes[0].first_month, lakes[0].last_month);
  // Start on the latest month in which every lake has an extent, else the last month.
  let start = months.length - 1;
  for (let i = months.length - 1; i >= 0; i--) {
    if (lakes.every((l) => hasExtent(byMonth(series[l.id]).get(months[i])))) {
      start = i;
      break;
    }
  }
  const rows = series[lakes[0].id].filter(hasExtent);
  return {
    lakes,
    series,
    months,
    start,
    cmpA: rows.find((r) => r.source === "optical")?.month ?? months[0],
    cmpB: rows[rows.length - 1]?.month ?? months[months.length - 1],
  };
}

function Switch({ id, checked, onChange, label, hint }: { id: string; checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChange(!checked)}
        className={`tap relative mt-0.5 h-8 w-14 shrink-0 rounded-full border-2 border-fg shadow-[3px_3px_0_var(--lilac)] transition-colors ${checked ? "bg-sun" : "bg-surface-2"}`}
      >
        <span className={`absolute left-1 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border-2 border-ink transition-transform ${checked ? "translate-x-6 bg-ink" : "translate-x-0 bg-fg"}`} />
        <span className="sr-only">{label}</span>
      </button>
      <label htmlFor={id} className="cursor-pointer text-sm">
        <span className="font-medium">{label}</span>
        {hint ? <span id={`${id}-hint`} className="block text-muted">{hint}</span> : null}
      </label>
    </div>
  );
}

export function MapExplorer({ archive, places }: { archive: SceneArchive; places: CityLake[] }) {
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [lakes, setLakes] = useState<LakeIndex[]>([]);
  const [series, setSeries] = useState<Record<string, Row[]>>({});
  const [months, setMonths] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ghost, setGhost] = useState(false);
  const [basemap, setBasemap] = useState<BaseMode>("monthly");
  const [focus, setFocus] = useState("all");
  const [mode, setMode] = useState<"time" | "compare">("time");
  const [cmpLake, setCmpLake] = useState("bellandur");
  const [cmpA, setCmpA] = useState("");
  const [cmpB, setCmpB] = useState("");
  const [ghostSel, setGhostSel] = useState<GhostProps | null>(null);
  const [ghostList, setGhostList] = useState<GhostFeature[]>([]);
  const [flyTo, setFlyTo] = useState<FlyTo | null>(null);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "unsupported">("loading");
  const [hoverLake, setHoverLake] = useState<string | null>(null);
  const [validation, setValidation] = useState<Validation | null>(null);
  const asideRef = useRef<HTMLElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let cancelled = false;
    loadAll()
      .then((d) => {
        if (cancelled) return;
        setLakes(d.lakes);
        setSeries(d.series);
        setMonths(d.months);
        setIdx(d.start);
        // Restore a shared view from the URL hash: #lake=varthur&m=2021-03&base=satellite&ghost=1
        const q = new URLSearchParams(window.location.hash.slice(1));
        const hm = q.get("m");
        const hl = q.get("lake");
        const hb = q.get("base");
        if (hm && d.months.includes(hm)) setIdx(d.months.indexOf(hm));
        if (hl) {
          const sharedPlace = places.find(l => l.id === hl || l.previous_marker_id === hl);
          if (sharedPlace) setFocus(sharedPlace.id);
          else if (d.lakes.some(l => l.id === hl)) setFocus(hl);
        }
        if (hb === "monthly" || hb === "map" || hb === "satellite" || hb === "none") setBasemap(hb);
        else if (hm || hl) setBasemap("map"); // Older shared links used implicit streets.
        if (q.get("ghost") === "1") setGhost(true);
        setCmpLake(d.lakes[0].id);
        setCmpA(d.cmpA);
        setCmpB(d.cmpB);
        setPhase("ready");
      })
      .catch(() => {
        if (!cancelled) setPhase("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, places]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setIdx((i) => {
        if (i >= months.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 650);
    return () => window.clearInterval(t);
  }, [playing, months.length]);

  useEffect(() => {
    if (!ghost || ghostList.length) return;
    fetch(withBase("/data/ghost_lakes.geojson"))
      .then((r) => r.json())
      .then((g: { features: GhostFeature[] }) => setGhostList(g.features))
      .catch(() => setGhostList([]));
  }, [ghost, ghostList.length]);

  // Reported events (from the validation set) that the satellite record picked up, as jump-to shortcuts.
  useEffect(() => {
    if (phase !== "ready") return;
    let cancelled = false;
    loadValidation().then((v) => { if (!cancelled) setValidation(v); }).catch(() => {});
    return () => { cancelled = true; };
  }, [phase]);

  // Keep the address bar in step with the view so any state can be shared or bookmarked.
  useEffect(() => {
    if (phase !== "ready" || !months.length) return;
    const q = new URLSearchParams();
    q.set("m", months[idx]);
    if (focus !== "all") q.set("lake", focus);
    if (basemap !== "map") q.set("base", basemap);
    if (ghost) q.set("ghost", "1");
    window.history.replaceState(null, "", "#" + q.toString());
  }, [phase, months, idx, focus, basemap, ghost]);

  // One-time entrance for the side panel (skipped with reduced motion).
  useEffect(() => {
    const el = asideRef.current;
    if (phase !== "ready" || !el) return;
    const gsap = registerGsap();
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.from(Array.from(el.children), { opacity: 0, y: 16, duration: 0.55, ease: "power2.out", stagger: 0.07, clearProps: "opacity,transform" });
    });
    return () => mm.revert();
  }, [phase]);

  const month = months[idx];
  const scene = archive.months[month];
  const place = places.find(p => p.id === focus);
  const sel = useMemo(() => lakes.map((l) => ({ lake: l, row: byMonth(series[l.id] ?? []).get(month) })), [lakes, series, month]);
  const missing = sel.filter((s) => !hasExtent(s.row)).length;
  const cmpLakeObj = lakes.find((l) => l.id === cmpLake) ?? places.find(l => l.id === cmpLake) ?? lakes[0];
  const moments = useMemo(() => {
    if (!validation) return [];
    const nameOf = (id: string) => (lakes.find((l) => l.id === id)?.name ?? id).replace(" (Halasuru Kere)", "").replace(" Lake", "");
    const out: { id: string; lake: string; month: string; label: string; outcome: string }[] = [];
    for (const e of validation.water_level) {
      if (e.outcome !== "hit" && e.outcome !== "partial") continue;
      const rows = series[e.lake];
      if (!rows) continue;
      const [a, b] = e.window.split("..").map((d) => d.slice(0, 7));
      const inWin = rows.filter((r) => hasExtent(r) && r.month >= a && r.month <= b);
      if (!inWin.length) continue;
      const low = e.signal === "extent_low";
      const pick = inWin.reduce((p, r) => (low ? (r.area_ha ?? Infinity) < (p.area_ha ?? Infinity) : (r.area_ha ?? -1) > (p.area_ha ?? -1)) ? r : p);
      out.push({ id: e.event_id, lake: e.lake, month: pick.month, outcome: e.outcome, label: `${nameOf(e.lake)}: ${low ? "drained or low water" : "overflow or high water"}, ${a.slice(0, 4)}` });
    }
    // Two reports of the same event can land on the same month; show one button.
    const seen = new Set<string>();
    return out
      .filter((m) => { const k = `${m.lake}|${m.month}|${m.label}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((x, y) => x.month.localeCompare(y.month));
  }, [validation, series, lakes]);

  if (phase === "loading") {
    return (
      <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6" aria-busy="true" role="status">
        <div className="skeleton h-[52dvh] w-full rounded-xl" />
        <div className="skeleton h-24 w-full rounded-xl" />
        <span className="sr-only">Loading lake data</span>
      </div>
    );
  }
  if (phase === "error") {
    return (
      <div role="alert" className="mx-auto max-w-xl p-6">
        <h1 className="font-serif text-2xl font-semibold">The lake data could not be loaded</h1>
        <p className="mt-2 text-muted">Check your connection and try again. The same figures are available as downloads on the <Link className="underline" href="/data/">data page</Link>.</p>
        <button type="button" onClick={() => { setPhase("loading"); setReloadKey((k) => k + 1); }} className="chip chip-square chip-primary mt-4">Try again</button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[minmax(0,1fr)_27rem]">
      <div className="flex flex-col lg:h-[calc(100dvh-var(--header-h))]">
        {mode === "time" ? (
          <>
            <div className="relative h-[54dvh] min-h-80 lg:h-auto lg:flex-1">
              <LakeMap
                archive={archive}
                places={places}
                month={month}
                lakes={lakes}
                series={series}
                ghost={ghost}
                basemap={basemap}
                focus={focus}
                flyTo={flyTo}
                onGhostSelect={setGhostSel}
                onSelectLake={setFocus}
                onStatus={setMapStatus}
                highlight={hoverLake}
                onHoverLake={setHoverLake}
                ariaLabel="Map of Bengaluru lakes showing open-water extent for the selected month"
                className="absolute inset-0"
              />
              {basemap === "monthly" && mapStatus !== "unsupported" && (
                <div className="scene-caption">
                  <span>Sentinel-2 · True colour</span>
                  <strong>{place?.name.split(" · ")[0] ?? lakes.find(l => l.id === focus)?.name.split(" (")[0] ?? "Bengaluru"}</strong>
                  {scene ? <a href={`https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-2-l2a/items/${scene.item}`}>Acquired {scene.date}</a> : <small>No optical scene this month</small>}
                </div>
              )}
              {mapStatus === "unsupported" ? (
                <div role="status" className="absolute inset-0 grid place-items-center bg-bg p-6 text-center">
                  <p className="max-w-sm">The interactive map needs WebGL, which is not available here. The table beside it and the <Link className="underline" href="/lakes/">lake pages</Link> show the same data.</p>
                </div>
              ) : null}
            </div>
            <div className="border-t-2 border-fg bg-surface px-4 py-2">
              {place ? <p className="text-sm text-muted"><a className="underline" href={place.osm ?? place.location_source?.url ?? BBMP_LOCATIONS_SOURCE}>{place.osm ? "Mapped outline · OpenStreetMap contributors" : `Reported location · ${place.location_source?.label ?? "BBMP lake list"}`}</a></p> : <SourceLegend />}
              {place?.register_status && (
                <div className="mt-2 space-y-1 text-sm">
                  <p className="font-semibold">{place.register_status.label}</p>
                  <p className="text-muted">{place.register_status.detail}</p>
                  <a className="tap inline-flex items-center underline" href={place.register_status.source_url}>{place.register_status.source_label}</a>
                </div>
              )}
              {basemap === "satellite" && mapStatus !== "unsupported" && <SatelliteCredit />}
            </div>
            <div className="scene-console border-t-2 border-dashed border-border px-4 py-3 sm:px-6">
              {basemap === "monthly" && <SceneStrip archive={archive} months={months} index={idx} select={i => { setPlaying(false); setIdx(i); }} />}
              <TimeSlider months={months} idx={idx} onIdx={(i) => { setPlaying(false); setIdx(i); }} lakes={lakes} series={series} playing={playing} onTogglePlay={() => setPlaying((p) => !p)} />
            </div>
          </>
        ) : (
          <div className="overflow-y-auto p-4 sm:p-6">
            {cmpLakeObj ? (
              <CompareView key={cmpLakeObj.id} archive={archive} lake={cmpLakeObj} rows={series[cmpLakeObj.id] ?? []} months={months} a={cmpA} b={cmpB} onA={setCmpA} onB={setCmpB} basemap={basemap} />
            ) : null}
          </div>
        )}
      </div>

      <aside ref={asideRef} aria-label="Details and controls" className="space-y-7 border-t-2 border-fg p-4 pb-8 sm:p-6 lg:h-[calc(100dvh-var(--header-h))] lg:overflow-y-auto lg:border-l-2 lg:border-t-0">
        <div className="relative">
          <p className="flex flex-wrap items-center gap-3">
            <span className="stamp">Est. 2016 · Sentinel-1 &amp; 2</span>
            <span className="stamp stamp-alt">Research · not official</span>
          </p>
          <h1 className="display mt-4">
            Bengaluru&apos;s <span className="swash">lakes</span>, <em>seen from space</em>
          </h1>
          <p className="mt-4 border-l-4 border-hot pl-3 text-[0.95rem] leading-relaxed text-muted">
            Browse dated satellite imagery of Bengaluru’s lakes since 2016. Three monitored lakes also have monthly water measurements.
            Estimates carry uncertainty and are not an official assessment.
          </p>
          <div className="mt-4">
            <ShareButton
              className="chip tone-peacock"
              title="Tidemark: Bengaluru lakes from space"
              text={(focus === "all" ? "Bengaluru's lakes" : (place?.name ?? lakes.find((l) => l.id === focus)?.name.replace(" (Halasuru Kere)", "") ?? "Lake")) + " in " + formatMonth(month) + ", from Sentinel satellite data (research estimate, not official)."}
              label="Share this view"
            />
          </div>
          <p className="mt-4 flex flex-col gap-1 text-sm font-semibold">
            <Link className="underline decoration-hot decoration-wavy decoration-2 underline-offset-4 hover:text-accent" href="/story/">New here? Take the short guided story <span aria-hidden="true">&rarr;</span></Link>
            <Link className="underline decoration-peacock decoration-wavy decoration-2 underline-offset-4 hover:text-accent" href="/moment/">See the lakes in your month <span aria-hidden="true">&rarr;</span></Link>
          </p>
        </div>

        <div role="group" aria-label="View mode" className="grid grid-cols-2 gap-3">
          {(["time", "compare"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setPlaying(false);
              if (m === "compare" && focus !== "all") {
                setCmpLake(focus);
                setCmpB(month);
                setCmpA(months[Math.max(0, idx - 12)]);
              } }} className={`chip chip-square ${m === "time" ? "tone-hot" : "tone-peacock"}`}>
              {m === "time" ? "Time slider" : "Compare dates"}
            </button>
          ))}
        </div>

        {mode === "compare" ? (
          <div className="panel tone-peacock">
            <p className="eyebrow mb-3" aria-hidden="true"><b>01</b>Compare</p>
            <label htmlFor="cmp-lake" className="block text-sm text-muted">Lake to compare</label>
            <select id="cmp-lake" value={cmpLake} onChange={(e) => {
              const l = lakes.find((x) => x.id === e.target.value);
              setCmpLake(e.target.value);
              const rows = (series[e.target.value] ?? []).filter(hasExtent);
              setCmpA(rows.find((r) => r.source === "optical")?.month ?? months[0]);
              setCmpB(rows[rows.length - 1]?.month ?? months[months.length - 1]);
              setFocus(l?.id ?? e.target.value);
            }} className="field mt-1">
              {lakes.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              <optgroup label="Satellite map">{places.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
            </select>
          </div>
        ) : (
          <div className="panel tone-hot">
            <p className="eyebrow mb-3" aria-hidden="true"><b>01</b>Explore</p>
            <label className="mb-1 block text-sm font-semibold" htmlFor="city-lake">Find a mapped lake</label>
            <select id="city-lake" className="field mb-2" value={focus} onChange={e => setFocus(e.target.value)}>
              <option value="all">Monitored lakes overview</option>
              <optgroup label="Monthly measurements">{lakes.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
              <optgroup label="Satellite map">{places.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
            </select>
            <Link href="/lakes/#atlas" className="tap mb-2 inline-flex items-center text-sm font-semibold text-accent underline decoration-wavy decoration-2 underline-offset-4">Search the Bengaluru lake atlas <span aria-hidden="true" className="ml-1">&rarr;</span></Link>
            {place && <p className="mb-3 text-sm text-muted">{place.osm ? "Satellite imagery and a mapped outline." : "The marker shows the approximate location from the linked source."} Monthly area and health estimates are unavailable for this lake.</p>}
            <p className="text-sm font-semibold" id="focus-h">Focus the map</p>
            <div role="group" aria-labelledby="focus-h" className="chip-row mt-2 flex flex-wrap gap-2.5">
              {[{ id: "all", name: "All lakes" }, ...lakes].map((l) => (
                <button key={l.id} type="button" aria-pressed={focus === l.id} onClick={() => setFocus(l.id)} className="chip">
                  {l.name.replace(" (Halasuru Kere)", "")}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="panel tone-peacock space-y-4">
          <p className="eyebrow tone-peacock" aria-hidden="true"><b>02</b>Layers</p>
          <div>
            <p className="text-sm font-semibold" id="base-h">Base map</p>
            <div role="group" aria-labelledby="base-h" aria-describedby="base-hint" className="chip-row mt-2 flex flex-wrap gap-2.5">
              {([["monthly", "Monthly imagery"], ["satellite", "2025 mosaic"], ["map", "Streets"], ["none", "No basemap"]] as const).map(([v, label]) => (
                <button key={v} type="button" aria-pressed={basemap === v} onClick={() => setBasemap(v)} data-testid={`base-${v}`} className="chip">
                  {label}
                </button>
              ))}
            </div>
            <p id="base-hint" className="mt-3 text-sm text-muted">
              {basemap === "monthly"
                ? "One Sentinel-2 overpass per month. Clouds remain visible. Monthly water estimates may use another acquisition. Contains modified Copernicus Sentinel data."
                : basemap === "satellite"
                ? "The Sentinel-2 cloudless basemap combines imagery from 2025. Moving the time slider changes the measured water extent."
                : basemap === "map"
                  ? "Roads and places from OpenFreeMap (OpenStreetMap data)."
                  : "Only the satellite water layers are drawn."}
            </p>
          </div>
          <Switch id="ghost-switch" checked={ghost} onChange={setGhost} label="Lost lakes (approximate)" hint="Tanks that have been built over, shown as approximate points with no outline." />
        </div>

        {mode === "time" ? (
          <section aria-labelledby="sel-h" data-testid="readout" className="panel tone-sun">
            <p className="eyebrow tone-sun mb-2" aria-hidden="true"><b>03</b>Water readout</p>
            <h2 id="sel-h" className="font-serif text-3xl font-extrabold italic leading-none tracking-tight">{formatMonth(month)}</h2>
            <table className="num mt-3 w-full text-left text-sm">
              <caption className="sr-only">Open-water area of each lake in {formatMonth(month)}</caption>
              <thead>
                <tr className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-muted">
                  <th scope="col" className="py-1 pr-2 font-semibold">Lake</th>
                  <th scope="col" className="py-1 pr-2 font-semibold">Water area</th>
                  <th scope="col" className="py-1 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody>
                {sel.map(({ lake, row }) => (
                  <Fragment key={lake.id}>
                    <tr
                      className={`border-t-2 border-dashed border-border align-top transition-colors ${hoverLake === lake.id ? "bg-surface-2" : ""}`}
                      onMouseEnter={() => setHoverLake(lake.id)}
                      onMouseLeave={() => setHoverLake(null)}
                      onFocus={() => setHoverLake(lake.id)}
                      onBlur={() => setHoverLake(null)}
                    >
                      <th scope="row" className="py-2 pr-2 font-semibold">
                        <Link className="underline decoration-hot decoration-2 underline-offset-4 hover:decoration-wavy" href={`/lakes/${lake.id}/`}>{lake.name.replace(" (Halasuru Kere)", "")}</Link>
                      </th>
                      {hasExtent(row) ? (
                        <>
                          <td className="py-2 pr-2 font-mono"><span className="text-base font-bold"><AnimatedNumber value={row.area_ha ?? 0} /></span> ha <span className="text-muted">± {fmtHa(row.unc_ha)}</span></td>
                          <td className="py-2"><SourceMark source={row.source} label={false} /></td>
                        </>
                      ) : (
                        <td colSpan={2} className="py-2 text-muted">No usable scene (cloud, and no radar scene)</td>
                      )}
                    </tr>
                    {row && headlineWarning(row) ? (
                      <tr>
                        <td colSpan={3}><DoubtLink row={row} lakeId={lake.id} testId={`readout-doubt-${lake.id}`} /></td>
                      </tr>
                    ) : null}
                    <tr aria-hidden="true" className={hoverLake === lake.id ? "bg-surface-2" : ""}>
                      <td colSpan={3} className="pb-2">
                        <MiniTrend rows={series[lake.id] ?? []} months={months} idx={idx} active={hoverLake === lake.id} onScrub={(i) => { setPlaying(false); setIdx(i); }} />
                      </td>
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
            {missing > 0 && missing < lakes.length ? (
              <p className="mt-2 rounded-lg border-2 border-dashed border-zest p-2 text-sm text-muted">Partial data: {missing} of {lakes.length} lakes have no usable scene this month.</p>
            ) : null}
            <p className="mt-3 text-sm text-muted">
              Only open water is counted. Dry lakebed, and water hidden under floating plants, is not.
              The ± is a half-pixel edge bound, not a confidence interval.
            </p>
          </section>
        ) : null}

        {mode === "time" && moments.length > 0 ? (
          <section aria-labelledby="moments-h" data-testid="moments" className="panel tone-zest">
            <p className="eyebrow tone-zest mb-2" aria-hidden="true"><b>04</b>From the news</p>
            <h2 id="moments-h" className="font-serif text-2xl font-extrabold leading-tight tracking-tight">Jump to a reported event</h2>
            <p className="mt-1 text-sm text-muted">
              Events from news reports that the satellite record also shows. Each button opens the month with the
              lowest or highest water inside the reported window.
            </p>
            <ul className="chip-row mt-3 flex flex-wrap gap-2.5">
              {moments.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => { setPlaying(false); setFocus(m.lake); setIdx(Math.max(0, months.indexOf(m.month))); }}
                    className="chip chip-square justify-start text-left"
                  >
                    <span>{m.label} <span className="font-mono text-xs text-muted">({formatMonth(m.month)}{m.outcome === "partial" ? ", partly matched" : ""})</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {ghost ? (
          <section aria-labelledby="ghost-h" className="panel tone-lilac">
            <p className="eyebrow tone-hot mb-2" aria-hidden="true"><b>05</b>Built over</p>
            <h2 id="ghost-h" className="font-serif text-2xl font-extrabold italic leading-tight tracking-tight">Lost lakes</h2>
            <p className="mt-1 text-sm text-muted">
              Approximate points from a Wikipedia table (CC BY-SA); the table is not exhaustive and no
              outlines are implied. WorldCover shows the share of built-up land within 300 m.
            </p>
            {ghostSel ? (
              <div className="mt-3 border-l-4 border-ghost bg-surface-2 py-2 pl-3 pr-2 text-sm" role="status">
                <p className="font-medium">{ghostSel.name}</p>
                <p>{ghostSel.occupied_today_by ?? "Use today not stated."}</p>
                {typeof ghostSel.worldcover_2021_builtup_frac === "number" ? (
                  <p className="text-muted">Built-up within 300 m (WorldCover 2021): {Math.round(ghostSel.worldcover_2021_builtup_frac * 100)}%</p>
                ) : null}
                {ghostSel.wikipedia_asterisk_unexplained ? <p className="text-muted">Marked with an unexplained asterisk in the source; the lake may partly survive.</p> : null}
                <a className="underline" href={ghostSel.source_url}>Source (Wikipedia)</a>
              </div>
            ) : null}
            <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1" aria-label="Lost lakes list">
              {ghostList.map((g) => (
                <li key={g.properties.name}>
                  <button type="button" className="tap w-full rounded-lg border-2 border-dashed border-border px-3 py-1 text-left text-sm font-medium hover:border-solid hover:border-ghost hover:bg-surface-2" onClick={() => { setGhostSel(g.properties); setFlyTo({ center: g.geometry.coordinates, zoom: 15, key: Date.now() }); }}>
                    {g.properties.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="rounded-xl border-2 border-dashed border-border bg-surface p-3 text-sm text-muted">
          Want the numbers behind a lake? See its page for charts, rainfall, flagged events and the
          health index, or read <Link className="font-semibold text-fg underline decoration-sun decoration-2 underline-offset-4" href="/methodology/">how it works and what failed validation</Link>.
        </p>
      </aside>
    </div>
  );
}
