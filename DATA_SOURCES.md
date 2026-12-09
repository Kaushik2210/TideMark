# Data sources

Every dataset used or planned, with licence and status. "Verified" means the endpoint was
actually called during development; anything else is planned and its docs must be checked
before the phase that uses it.

| Source | Used for | Licence | Access | Status |
| --- | --- | --- | --- | --- |
| OpenStreetMap API (`api.openstreetmap.org`) | Lake polygons (Phase 1), fetched by pinned ID | ODbL 1.0, © OpenStreetMap contributors | `/api/0.6/{way\|relation}/ID/full.json` | Verified 2026-11-20: all three lakes retrieved |
| OpenStreetMap via Overpass API | Finding candidate features (`discover` only) | ODbL 1.0 | `overpass-api.de`, `overpass.kumi.systems`, `overpass.private.coffee` | Unreliable: on 2026-11-19/20 the main instance returned 502/406 and the mirrors timed out or worked only intermittently |
| Microsoft Planetary Computer STAC | Sentinel-2 L2A, Sentinel-1 RTC, ESA WorldCover (Phases 2, 3, 5) | Sentinel: free, full and open (Reg. 1159/2013); WorldCover: CC BY 4.0 | `https://planetarycomputer.microsoft.com/api/stac/v1/` | Verified 2026-11-20: `sentinel-2-l2a` collection starts 2015-06-27; B03/B11/SCL are COGs; items carry `eo:cloud_cover`, `s2:processing_baseline`, `proj:code`. No reflectance offset in metadata (see D-011). Sentinel-1 RTC verified 2026-11-20 (see next row); WorldCover not yet checked |
| Planetary Computer `sentinel-1-rtc` | Radar water masks for cloudy months (Phase 3) | Sentinel: free, full and open | Same STAC API; COG assets `vv`, `vh` | Verified 2026-11-20: 10 m, float32 linear gamma-0 power, no-data -32768, about 24-36 scenes/year over Bengaluru, mostly descending VV+VH |
| Microsoft Building Footprints, Planetary Computer `ms-buildings` | Buildings inside and around each outline; second built-up reference (Phase 5) | ODbL 1.0 | GeoParquet on Azure (`abfs://footprints/delta/2023-04-25/.../RegionName=India/quadkey=123303312`), read with adlfs | Verified 2026-11-20: partition has about 1.10 million buildings (base release 2022-07-06 has 1.105 million, so the delta is the same data lightly updated), imagery 2017-03-30 to 2021-07-25. Not dated per building. Footprints stay in the local cache; only aggregates are published |
| Copernicus Data Space | Fallback for Sentinel data | Copernicus open terms | CDSE STAC | Planned, not checked |
| Open-Meteo Historical Weather API | Daily rainfall per lake centroid, ERA5 model (Phase 4) | CC BY 4.0; free tier is non-commercial use only, under 10,000 calls/day (terms read 2026-11-20) | `archive-api.open-meteo.com/v1/archive`, `models=era5` | Verified 2026-11-20: 4,001 daily values per lake, no missing days; grid cells 13.0N/77.75E (Bellandur, Varthur) and 13.0N/77.5E (Ulsoor). Hourly data not used |
| OpenStreetMap waterways (`/api/0.6/map.json`) | Inflow/outflow points for foam context (Phase 4) | ODbL 1.0, © OpenStreetMap contributors | OSM API bbox query around each lake | Verified 2026-11-20: 5-10 candidate points per lake; direction unverified |
| JRC Global Surface Water v1.3, Planetary Computer `jrc-gsw` | Independent sanity check of water masks (Phase 6) | Free (STAC lists the licence as proprietary; JRC/Copernicus open access) | COG assets `occurrence`, `seasonality`, `extent`, `recurrence`, `change`, `transitions`; 10x10 degree tile `70E_20Nv1_3_2020`, 30 m, 1984-2020 | Verified 2026-11-22; occurrence and seasonality used, see VALIDATION.md |
| Karnataka Tank Conservation and Development Authority (KTCDA, formerly KLCDA) lake lists | Official boundaries / lake list (Phase 5) | Not stated | `ktcda.karnataka.gov.in` "List of lakes in Bengaluru" (per search listing: separate downloads for BBMP, BDA and other agencies); OpenCity (`data.opencity.in`) republishes government lake lists as PDF | Searched 2026-11-20. **Not used.** The KTCDA page itself could not be fetched (proxy error; I did not pursue a workaround). Lists appear to be PDFs of names, with no boundary polygons, and no reuse licence found. CSEI (2022) reports the KLCDA list covered about 210 lakes inside BBMP limits with many wrongly located |
| CSEI/ATREE "Bengaluru Lakes Masterlist" (crowdmapped) | Possible lake boundaries (Phase 5) | Not stated | Google Drive folder linked from the CSEI post "Crowdmapping Bengaluru's Lakes" (2022-02-28) | Found 2026-11-20, **not used**: described as open-access but no licence is stated, and it was built partly from Survey of India toposheets and Google Earth, whose reuse terms are unclear. Worth asking the authors (the post gives a contact) whether it can be licensed for reuse |
| Bengaluru GIS portal (`kgis.ksrsac.in/bengalurugis`) | Possible official layers | Unknown | Web portal | Appeared in searches; not examined and not used |
| ESA WorldCover 2020 (v100) and 2021 (v200), Planetary Computer `esa-worldcover` | Built-up context around lakes and calibration target for the built-up rule (Phase 5) | CC BY 4.0 | Same STAC API; one 3x3 degree tile (N12E075) covers Bengaluru | Verified 2026-11-20: 10 m classes, both years present. The two years are different algorithm versions and are not used as a change signal |
| Wikipedia, "Lakes in Bengaluru", Former reservoirs table | Ghost Lakes: names, what occupies each site today, approximate points (Phase 5) | CC BY-SA 4.0 (Wikipedia text) | MediaWiki API `action=parse`, revision id stored in the output | Verified 2026-11-20: 24 rows with coordinates, all inside Bengaluru. The table says it is "not exhaustive". Points only, marked `location_approximate`; no outlines. Other historical inventories (IISc, Survey of India toposheets) were not used: no open geometry confirmed |

## Retrieved geometries

Retrieval date and the latest OSM edit time are stored per lake in `data/lakes.geojson`
(`retrieved`, `osm_last_edit`, `source_refs`).

Areas computed from the OSM outlines on 2026-11-20: Bellandur 315.4 ha, Varthur 154.3 ha,
Ulsoor 37.9 ha. These are mapped outlines (some may trace the water edge, some the lake bed or
bund) and are not official or surveyed figures. Do not compare them with published areas until
Phase 5 reconciles the boundary definitions.

## Attribution text

"Contains modified Copernicus Sentinel data. Lake boundaries © OpenStreetMap contributors (ODbL)."

## Basemap (website)
OpenFreeMap vector tiles and styles (`tiles.openfreemap.org`), © OpenMapTiles, data from OpenStreetMap
(ODbL). No key. Loaded by visitors' browsers at view time; not stored in this repository.

The explorer opens on **Monthly imagery**. The **Streets** option uses OpenFreeMap. The optional annual reference basemap is EOxCloudless 2025 by EOX IT
Services GmbH (`tiles.maps.eox.at`; contains modified Copernicus Sentinel data 2025), free for
non-commercial use with attribution. The map streams detail tiles and serves a bundled overview for the Bengaluru area.
The overview stitches the unaltered colours of WMTS tiles from layer `s2cloudless-2025_3857`,
Google matrix level 11, columns 1464 through 1467 and rows 948 through 950, into one WebP.
Retrieved 2026-11-25. The fixed mosaic is shown only when the annual reference option is selected.
See the [EOX map service](https://maps.eox.at/) and [imagery licence](https://cloudless.eox.at/documentation/license).

## Dated Sentinel-2 imagery

Monthly imagery uses the Sentinel-2 L2A `visual` true-colour asset. From the archived candidate scenes
dated within each month, we choose the lowest whole-scene cloud percentage and break ties by item ID.
All lakes in the view share one acquisition date. A lake may be cloudy or outside a valid swath, and
its water measurement can come from a different optical date or radar. The linked STAC item identifies
the exact acquisition. No temporal interpolation or alternate-year filling is used.
The overview is resampled in Web Mercator, and detail tiles use the same item and asset.
Contains modified Copernicus Sentinel data. [Planetary Computer collection](https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a).

## Mapped water bodies

`web/public/data/city-lakes.geojson` is a separate OpenStreetMap-derived directory (ODbL 1.0),
built from the [Karnataka extract](https://download.openstreetmap.fr/extracts/asia/india/karnataka.osm.pbf).
The extract was published on 27 November 2026. Each feature links to its source way or relation.
The directory includes 595 additional polygons with representative points inside the study rectangle
(77.4°E to 77.8°E, 12.7°N to 13.2°N). It includes named lakes, tanks, reservoirs, ponds and basins.
An unnamed feature is included when tagged as a lake, tank or reservoir, including the legacy
`landuse=reservoir` tag. English names, Kannada names and aliases depend on what contributors supplied.
Features overlapping a monitored outline by more than 80% of the smaller polygon are omitted.
The atlas also links to the three monitored lakes. Coverage follows the rectangle and available
OSM tagging. The simplified outlines are for display and do not represent historical shorelines or
official boundaries.

To refresh the directory, install `pipeline[directory]` and run
`python pipeline/scripts/city_lakes.py path/to/karnataka.osm.pbf`.
The 27 November input PBF has SHA-256
`ad166a6c7b24e863f4c6b230bb6e000563567ed047056ae07f1221752ace8f55`.

## Published lake custodian records

`web/public/data/lake-custodians.json` transcribes factual fields from the seven-page
[Bengaluru lakes custodian table archived by Citizen Matters](https://citizenmatters.in/wp-content/uploads/2022/07/Bengaluru-Lakes-Custdians-List-5.pdf).
All 206 numbered source rows are included (167 BBMP, 33 BDA, 5 KFD, 1 BMRCL). Records use the
agency and source row number as their ID. Lake names, alternate names, zones and wards retain
the source spellings with whitespace normalized. Missing fields are null.
The list reflects the agencies and jurisdictions at publication and contains entries outside the
then-BBMP limits. It overlaps the map inventory and supplies no verified coordinates. These
records should not be added to the polygon count or treated as current custodianship.
The source PDF has SHA-256
`5421c9608489221b8c556c60ead51e19e0eb7b0a66d5a7b27474121aac5f2101`.

## BBMP active-list map cross-check

The [Karnataka Legislative Council reply of 13 March 2025](https://kla.kar.nic.in/council/Replies/unstarred/13032025/usq778%2813032025%29.pdf) lists 183 active lakes in the former BBMP remit in Annexure 2. As of the 8 December 2026 review, this was the latest official named operational roster we could verify. December 2026 reporting cites 183 lakes in [GBA water-storage data as of 1 November 2026](https://newsable.asianetnews.com/amp/karnataka-news/bengaluru-lake-water-levels-decline-weak-monsoon-groundwater-concerns-rise-articleshow-p995no1). That report gives a total. A public, named successor register for the five corporations could not be verified.

Of the 183 register entries, 182 are linked to a verified outline or reported marker in TideMark. The December review checked 95 outstanding rows and confirmed 69. It also corrected a previously linked Avalahalli Lake entry using EMPRI survey data. A follow-up confirmed ten more locations. A further parcel review confirmed 15 more locations. Bhimana Kuppe is searchable by its register name and opens the historical Bheemanakuppa outline. The atlas marks its active status as disputed. See the parcel review below.

The atlas supplement at `web/public/data/bbmp-lake-locations.geojson` contains 140 reviewed records. Of these, 127 supply the register name as a search alias for an existing outline. For these links, a populated `source_row` identifies a point in the [BBMP lake point CSV](https://acrenkey.com/blogs/assets/data/bengaluru-bbmp-lakes.csv), and a null `source_row` indicates a reference point within the linked OpenStreetMap outline. The December entries include an `evidence` note and source link. Sources include the [historical lake masterlist](https://data.opencity.in/dataset/map-lakes-streams-bengaluru-urban-within-bbmp-area), [KSRSAC tank inventory](https://data.opencity.in/dataset/lakes-and-ponds-in-bengaluru-district), EMPRI lake surveys, and the municipal monitoring system.

13 supplement entries appear as approximate reported-location markers. Five are from the [BBMP point data catalogued by OpenCity](https://data.opencity.in/dataset/bbmp-lakes/resource/b45946a5-026d-44f7-96c2-063810e54bb4), which credits Ojas Shetty and identifies the data as public domain. The EMPRI field survey supplies the coordinates for markers including Srinivasapura, Gangasetty and Vishwaneedum. A marker with a separate source uses its `location_source` label and link in the atlas. Water extent and current lake condition require separate evidence.

### Bhimana Kuppe parcel review

Reviewed 9 December 2026. The March 2025 roster lists Bhimana Kuppe among its 183 lakes, and the public BBMP monitoring dashboard lists the name. The [December 2025 Council reply](https://kla.kar.nic.in/council/Replies/unstarred/18122025/usq1448%2818122025%29.pdf#page=11) is the latest parcel-specific official finding verified in this review. It cites a letter dated 8 July 2024 from the Assistant Director of Land Records finding no lake on Bhimana Kuppe survey 180. The [historical EMPRI field atlas](https://data.opencity.in/dataset/914d6bf1-2d10-458a-96a5-ff51d6d8f36e/resource/aca0f147-e9e6-4ce9-bfaa-eaaf2fb1a90b/download/bma_vol-ii_bengaluru-south.pdf#page=116) describes Bheemanakuppe Hosakere across survey 180 and Ramohalli survey 44. TideMark retains the [mapped water-body outline](https://www.openstreetmap.org/way/253596652).

The Karnataka Revenue Department publishes the [Bheemanakuppe village survey sheet](https://landrecords.karnataka.gov.in/service3/FileDownload.aspx?file=%5c%5cbhm-db-pp05%5cDistrict%5cMapshared%5c18732.pdf). The [georeferenced KGIS survey polygons](https://kgis.ksrsac.in/kgismaps/rest/services/CadastralData_Admin/Dynamic_CadastralData_Admin/MapServer/5/query?where=LGD_VillageCode%3D613017%20AND%20surveynumberi%20IN%20%28130%2C177%2C180%29&outFields=OBJECTID%2CKGISVillageID%2CLGD_VillageCode%2Csurveynumberi%2CLabel&returnGeometry=true&outSR=4326&f=geojson) identify the village as J.I.Bheemanakuppe (LGD 613017). Intersecting those parcels with the lake polygons in UTM zone 43N (EPSG:32643) gives the following approximate areas.

| Survey parcel | Parcel area | Overlap with TideMark’s OpenStreetMap outline | Overlap with KSRSAC tank 111 |
| --- | ---: | ---: | ---: |
| 130 (KGIS object 3256790) | 1.31 ha | 1.31 ha (entire parcel) | 1.31 ha (entire parcel) |
| 180 (KGIS object 3256719) | 27.26 ha | 5.44 ha | 5.06 ha |
| 177 (KGIS object 3256818) | 2.47 ha | 0.29 ha | 0.52 ha |

The [Second Census of Water Bodies, Karnataka schedule](https://mowr.nic.in/irrigationcensus/OGD/WB2/WB2_WATERBODYSCHEDULE_KARNATAKA.csv) enumerated Bheemanakuppe Tank on 27 February 2026, ID `1/29/525/005762/0613017/0001`. It records survey 130 and lists the tank as out of use. Its published coordinate, 12.91028° N, 77.4363017° E, falls in survey 177 (KGIS object 3256818). A [July 2026 field study](https://www.ijltemas.in/submission/online/article/download/5295/7214) reports sampling in 2024–25 at a published site within the TideMark outline and outside surveys 130 and 180. The overlay establishes where the published outlines intersect. The official classification and current use remain disputed.

### Bhimana Kuppe satellite observations

The clear Sentinel-2 L2A scene of 23 November 2026 shows about 24 ha of open water within the OpenStreetMap outline. TideMark’s optical classifier measured 24.39 ha there, and the Sentinel-2 scene classification layer flagged 25.35 ha as water in the same image. All 3,267 grid cells inside the outline were usable. Cloud and shadow masked the entire outline on 3 and 8 December. [23 November Sentinel-2 scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-2-l2a/items/S2C_MSIL2A_20261123T051121_R019_T43PGQ_20261123T095510) · [3 December scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-2-l2a/items/S2C_MSIL2A_20261203T051201_R019_T43PGQ_20261203T081407) · [8 December scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-2-l2a/items/S2B_MSIL2A_20261208T051219_R019_T43PGQ_20261208T084600)

Sentinel-1 radar on 8 December classified about 25.5 ha within the same outline as likely water using TideMark’s −14 dB VV threshold and mask cleanup. Across the area flagged by either image, 87% was flagged by both. The 0.29 ha sliver of survey 177 within the outline covers only 28 cells at 10 m resolution, and its optical and radar classifications vary. The imagery supports water in the lake as a whole through 8 December. The February 2026 census remains the latest verified field record addressing use. [8 December Sentinel-1 radar scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-1-rtc/items/S1D_IW_GRDH_1SDV_20261208T003931_20261208T003956_005806_00B2E5_rtc) · [Karnataka census schedule](https://mowr.nic.in/irrigationcensus/OGD/WB2/WB2_WATERBODYSCHEDULE_KARNATAKA.csv)
