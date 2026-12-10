/** Plain-language meaning of every column in the downloadable monthly CSV. Wording follows the pipeline docs; a test checks it covers every column. */
export interface Column { name: string; unit: string; meaning: string; caveat?: string }

export const COLUMNS: Column[] = [
  { name: "month", unit: "YYYY-MM", meaning: "Calendar month the row describes." },
  { name: "source", unit: "optical | fused | radar | none", meaning: "Which satellite data the area comes from. none means no usable scene, so the area is empty, not zero.", caveat: "Radar and optical define water slightly differently." },
  { name: "area_ha", unit: "hectares", meaning: "Open-water area for the month, from the source above.", caveat: "Open water only: dry lakebed and water under floating plants are excluded. A 0 means measured dry, an empty cell means not measured." },
  { name: "unc_ha", unit: "hectares", meaning: "A geometric bound: roughly half a pixel along the water edge.", caveat: "Not a statistical confidence interval." },
  { name: "confidence", unit: "0 to 1", meaning: "A heuristic ranking aid for how much to trust the month.", caveat: "Not a probability." },
  { name: "optical_ha", unit: "hectares", meaning: "Open-water area from Sentinel-2 optical imagery alone, where available." },
  { name: "radar_ha", unit: "hectares", meaning: "Open-water area from Sentinel-1 radar alone, where available." },
  { name: "ndci_median", unit: "index", meaning: "Median normalised chlorophyll index over the lake's water in an optical month.", caveat: "A statistic, not a water-quality measurement. These lakes sit high in almost every month." },
  { name: "fai_frac", unit: "0 to 1", meaning: "Share of the lake's water-core pixels whose floating-algae index exceeds 0.02.", caveat: "Floating algae and floating plants both raise it." },
  { name: "floating_mat", unit: "True | False", meaning: "Candidate flag: at least a quarter of water-core pixels look like floating material.", caveat: "A candidate, not a validated detection." },
  { name: "foam_ha", unit: "hectares", meaning: "Area of foam-like white patches near the water.", caveat: "Candidate only. Spectra alone cannot separate foam from thin cloud, roofs or sand: review images before believing one." },
  { name: "haze", unit: "True | False", meaning: "Contamination flag: the month's optical water looks like haze or thin cloud, so its optical figures should be read with caution." },
  { name: "rain_mm", unit: "millimetres", meaning: "Rainfall for the month over the lake, from the ERA5 reanalysis via Open-Meteo.", caveat: "A modelled estimate, not a rain-gauge reading." },
];
