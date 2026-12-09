import { readFileSync } from "node:fs";
import path from "node:path";
import type { CityLake, SceneArchive, EventItem, Health, LakeCustodian, LakeIndex, RainResponse, Row, Validation } from "./types";

/** Build-time readers for the static JSON bundle in public/data (server components only). */
const DATA = path.join(process.cwd(), "public", "data");

function read<T>(...parts: string[]): T {
  return JSON.parse(readFileSync(path.join(DATA, ...parts), "utf-8")) as T;
}

export const getLakes = () => read<LakeIndex[]>("lakes.json");
export const getSeries = (id: string) => read<Row[]>("series", `${id}.json`);
export const getEvents = (id: string) => read<EventItem[]>("events", `${id}.json`);
export const getHealth = (id: string) => read<Health>("health", `${id}.json`);
export const getValidation = () => read<Validation>("validation.json");
export const getRainResponse = (id: string) => read<RainResponse>("rain_response", `${id}.json`);

export const getArchive = () => read<SceneArchive>("scenes", "index.json");
export const getLakeCustodians = () => read<LakeCustodian[]>("lake-custodians.json");
export function getCityLakes() {
  const outlines = read<{ features: { properties: CityLake }[] }>("city-lakes.geojson")
    .features.map(f => f.properties);
  const locations = read<{ features: {
    geometry: { coordinates: [number, number] };
    properties: { id: string; name: string; outline_id: string | null; location_source?: CityLake["location_source"]; previous_marker?: boolean; register_status?: CityLake["register_status"] };
  }[] }>("bbmp-lake-locations.geojson").features;
  const byId = new Map(outlines.map(place => [place.id, place]));
  const points: CityLake[] = [];
  for (const { geometry: { coordinates: [lon, lat] }, properties: { id, name, outline_id, location_source, previous_marker, register_status } } of locations) {
    const outline = outline_id ? byId.get(outline_id) : undefined;
    if (outline) {
      if (previous_marker) outline.previous_marker_id = id;
      if (register_status) outline.register_status = register_status;
      const aliases = name.split(/[()/]/).map(part => part.trim()).filter(Boolean);
      outline.aliases = [...new Set([...outline.aliases, name, ...aliases])];
    } else if (!outline_id) {
      points.push({ id, name, name_kn: null, osm: null, location_source, bbox: [lon, lat, lon, lat], kind: null, named: true, aliases: [] });
    }
  }
  const places = [...outlines, ...points];
  const counts = new Map<string, number>();
  for (const p of places) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
  return places.map(p => {
    if (counts.get(p.name) === 1) return p;
    const [w, s, e, n] = p.bbox;
    const position = `${((s + n) / 2).toFixed(3)}°N, ${((w + e) / 2).toFixed(3)}°E`;
    return { ...p, name: `${p.name} · ${position}` };
  });
}
