# Decisions

Short log of non-obvious choices. Newest last.

## D-001 Project name: Tidemark
Chosen by the maintainer. Python package `tidemark`; repository `Kaushik2210/TideMark`.

## D-002 Python 3.11 via uv
The brief specifies Python 3.11. The dev machine has 3.12/3.13, so `uv` provisions 3.11
in `pipeline/.venv`. CI pins 3.11.

## D-003 Lake boundaries: OSM first, official data later
Phase 1 uses OpenStreetMap (ODbL) via Overpass. A search for an official Karnataka / Lake
Development Authority machine-readable boundary set with a reuse licence is scheduled
for Phase 5 (it feeds encroachment). Until a licensed source is confirmed, OSM is the boundary
and encroachment results will say so. Not yet verified: whether any official dataset is reusable.

## D-004 Registry pins explicit OSM IDs
Lakes are defined in `pipeline/config/lakes.yaml` with explicit `way/ID` / `relation/ID` refs
(unioned into one polygon). IDs are discovered with `tidemark-registry discover` and pinned by
hand, rather than auto-picked by name, because OSM names are ambiguous (e.g. "Chikka Bellanduru"
is a different, smaller lake from Bellandur). Lakes with no verified ID stay `status: pending`
and are skipped, never guessed.

## D-005 Areas computed in UTM 43N (EPSG:32643)
Equal-enough area for lake-sized polygons around 77.6 E; avoids geodesic dependencies.

## D-006 Registry build uses the OSM API; Overpass only for discovery
The public Overpass instances were unreliable during setup (502, 406 and timeouts on all three
mirrors). Pinned lakes are therefore fetched by exact ID from the OSM API
(`/api/0.6/{way|relation}/ID/full.json`, `osm_api.py`), one small cached request per feature.
Overpass (`overpass.py`, with mirror rotation, backoff and an on-disk cache) is kept only for
`tidemark-registry discover`. Both clients use a generic User-Agent. Because the OSM API has no
database timestamp, `lakes.geojson` records each feature's latest edit time (`osm_last_edit`).

## D-008 Per-scene Otsu needs a plausibility guard
Plain per-scene Otsu on MNDWI split vegetation classes into fake "water" when a lake was
mostly vegetated or dry (Varthur, Feb 2024). Otsu is now accepted only when bimodal and
inside [-0.15, 0.35]; otherwise MNDWI > 0 is used and the row is flagged. Chosen after
looking at real scenes, so it is a heuristic to be tested in Phase 6.

## D-009 Scene choice by lake-level cloud, via SCL
Months are resolved by the cloud/no-data fraction over the lake polygon, not by scene-level
`eo:cloud_cover`, after finding a 0.08%-cloud scene with no data over Varthur.

## D-010 Months without a usable scene stay in the series
Rows carry `status` (`ok`, `no_scene`, `too_cloudy`, `error`). Gaps are data, not omissions;
Phase 3 fills cloudy months with Sentinel-1.

## D-011 Reflectance offset derived from processing baseline
Items and assets expose no offset, so DN -> reflectance subtracts 1000 for baseline >= 04.00.
This follows ESA's processing-baseline convention; there is a unit test for both eras.

## D-012 Radar threshold is a fixed -14 dB, calibrated against optical
The textbook -18 dB and per-scene Otsu both under-performed against clean optical masks (mean IoU
0.38 and 0.53); a fixed -14 dB reached 0.71 (leave-one-out 0.71). Evidence and caveats in
docs/fusion.md. The Phase 2 "plausible Otsu range" idea was not carried over to radar.

## D-013 Fusion is pixel-level with optical priority
Optical pixels win where valid, radar fills cloud gaps, and months are labelled optical, fused or
radar. Pixel masks are cached (`.cache/s2_masks`, `.cache/s1_months`) so fusion can be rerun
without refetching imagery. Unknown pixels are excluded rather than assumed dry.

## D-014 Images and videos are generated from pipeline outputs only
Per-lake before/after image, trend chart and time-lapse video are rendered by `tidemark-media`
from the same files the site will use; map colour shows the sensor behind each month. Output
goes to `docs/media/`.

## D-015 Commits carry no tool attribution
Commit messages and repository files contain no AI-tool trailers or contributor entries, per
the maintainer's instruction.

## D-016 Rainfall is regional ERA5 via Open-Meteo, events are 3-day totals >= 40 mm
`models=era5` is pinned (era5_land returned only nulls for precipitation; "best match" mixes
models). The ~28 km grid means rainfall is regional (Bellandur and Varthur share a cell). A rain
event is a run of days whose trailing 3-day total is >= 40 mm (heuristic; about 5 per year).
The free API is non-commercial only (CC BY 4.0, verified 2026-11-20): Tidemark must stay
ad-free and subscription-free or move to a paid plan.

## D-017 Bloom signals: FAI absolute, NDCI relative
NDCI is 0.3-0.6 in nearly every month on all three lakes, so no absolute NDCI "bloom" threshold
discriminates. NDCI is reported as a statistic and flagged only as top-decile for the lake's own
record. FAI > 0.02 on at least 25% of water-core pixels gives the floating-mat candidate.

## D-018 Haze QC from SWIR over "water", plus a cloud buffer for foam
Sen2Cor's SCL misses thin cloud and haze: it labelled hazy pixels as water, and cloud edges
looked like 6 ha of foam on Bellandur. Water absorbs SWIR (B11 ~0.01-0.03 in every clean month
seen), so a median B11 over water above 0.04 marks the month contaminated (seen: 0.057, 0.219).
Contaminated months are excluded from all optical-derived candidates and extent anomalies, and
foam candidates within 50 m of masked cloud are dropped. The 0.04 cut and 50 m buffer rest on a
handful of inspected scenes. This also means some Phase 2 optical water areas are less reliable.

## D-019 SAR texture is not used for foam (deviation from the brief)
The brief suggests SAR texture as a foam cue. The radar cache stores masks, not backscatter, and
there is no calibration data for how foam looks in VV for these lakes, so a texture rule would be
invented. Revisit after Phase 6 ground truth.

## D-020 Inflow/outflow points come from OSM waterways, direction unverified
Waterway lines (drain, stream, river, canal, ditch) ending within 40 m of a lake are labelled
inflow or outflow from OSM digitising direction, which is usually downstream but not checked on
the ground. Foam within 150 m of such a point is tagged `near_inlet`.

## D-021 No official boundary dataset is used (nothing licensed and machine-readable was found)
Searched for Karnataka/KTCDA and related open data. Found lists published as PDFs without
polygons, a crowdmapped masterlist with no stated licence, and a GIS portal not examined (see
DATA_SOURCES.md). The OSM outline therefore stays the boundary, and every encroachment figure says
"relative to the OSM outline". A licensed official dataset, if obtained, would replace it by
changing `pipeline/config/lakes.yaml`.

## D-022 Ghost Lakes are approximate points from Wikipedia, in their own CC BY-SA file
The only open source found with per-lake coordinates and "what is there now" is the Wikipedia
Former reservoirs table. Features are points marked `location_approximate`; no outline is drawn or
implied. WorldCover built-up share within 300 m is added as independent evidence. One row carries an
asterisk that the table does not explain; it is kept and flagged. The file is CC BY-SA 4.0 and kept
separate from the CC BY data.

## D-023 WorldCover is a snapshot; a spectral built-up proxy was tried and dropped
WorldCover 2020 (v100) and 2021 (v200) are different algorithm versions, so they are used as
snapshots only, never as a change signal. I first tried a Sentinel-2 NDBI/NDVI built-up rule
calibrated to WorldCover 2021 (F1 0.76, precision 0.70, recall 0.83 outside the outlines).
Two things sank it: the optimum was a plateau where NDBI contributed nothing (any NDBI cut from
-0.6 to -0.12 gave the same score, so the rule was just "NDVI below about 0.4"), and inside the
outlines it tracked dryness, not construction (Varthur "built-up" jumped from 5 ha in 2020 to
138 ha in 2021 while its wet footprint fell to 1 ha, then fell back as the lake refilled). The
calibration grid is kept as `docs/encroachment_ndbi_calibration_grid.csv`.

## D-024 Encroachment candidate = water lost and now built-up, with a range
A pixel counts when it was usually water in 2016-2018, is almost never water in clean optical months
of 2023-2026, and is built-up according to WorldCover 2021 and/or Microsoft building footprints.
Central estimate uses early wet share >= 25% and recent wet share <= 5%; the range comes from a
3x3 grid of those thresholds and from requiring both references (low) or either (high). It is a
satellite candidate relative to the unofficial OSM outline, not a survey or legal finding. Building
footprints are a 2017-2021 snapshot, not a time series.

## D-025 Ground truth only from pages that were opened and read
`validation/ground_truth.csv` rows cite a primary https source whose date and facts were read from
the page itself, never from a search snippet. Social-media posts, Reddit and unread items were
excluded. Rows that are state reports use the publication date and say so. Fires and court orders
are kept as context but marked `none` because nothing here can observe them.

## D-026 Water-level scoring uses observation dates and a size test, after a flawed first pass
The first scorer used a percentile rank of the month's area and averaged months; it produced a
false Ulsoor hit (27 ha against a 29 ha median, from a scene taken before the draining) and diluted
a real Bellandur overflow. It now uses each scene's own date (10-day window), requires the area to be
both in the lowest/highest quartile and at most 0.6 / at least 1.25 of the lake median, and uses the
most extreme observation for short events. Events with no observation in their window are "not
observed". Both versions are described in VALIDATION.md.

## D-027 Precision of pipeline events is reported only as a lower bound
The ground truth is incomplete and biased towards dramatic news events, so an unmatched pipeline event
is not a false positive.

## D-028 A foam supplementary test uses every low-cloud scene, not just the monthly best
To avoid blaming the method for the monthly best-scene design, foam windows were also tested on all
Sentinel-2 scenes up to 50% tile cloud. It still found no foam.

## D-029 The website uses no tile key: the map is data-first and street tiles are opt-in
The default map draws only our own layers (OSM-derived outlines, satellite extents, ghost-lake points)
on a plain background, so the site works with no account or key. CARTO basemaps need a key that was not
created. OpenStreetMap's public tile server is available behind a "Street map context" switch that is
off by default, so no tile request is made unless a visitor asks. The OSM tile usage policy allows light,
attributed use but not heavy traffic; `NEXT_PUBLIC_BASEMAP_URL` / `NEXT_PUBLIC_BASEMAP_ATTRIBUTION`
let a deployment swap in a provider that permits its load.

## D-030 Static export, with the MapLibre worker served as a separate file
The site is a static Next.js export (no server needed, hostable anywhere). MapLibre 6 is ESM-only and
its worker is not bundled, so `scripts/copy-maplibre-worker.mjs` copies the worker to `public/maplibre/`
as `.js` (some static hosts serve `.mjs` as text/plain) and the map registers it with `setWorkerUrl`.
The map container sits inside a wrapper div because MapLibre forces `position: relative` on its own
element, which collapsed an `absolute inset-0` container to zero height (caught by the smoke test).

## D-031 Citizen photos: row-level security, not the website, guarantees moderation
The public (anon) role can only insert `pending` rows and upload to a private bucket; it can read only
`approved` rows and only public columns. Approval needs the service-role key, which is never shipped.
Plain `fetch` against Supabase's REST/Storage endpoints is used instead of `supabase-js` to avoid a
dependency for three calls. The browser generates the row id so no read-back of pending rows is needed.

## D-032 Photos are re-encoded in the browser to strip EXIF and downsized
Canvas re-encoding drops GPS and camera metadata before upload and caps size at 2000 px / 5 MB. Cost:
a lossy re-encode and no server-side check. Uploads stay switched off (with an explanation) when no
project is configured, so a fork never shows a form that cannot work.

## D-033 Report card is drawn on a canvas in the browser
No image service or screenshot dependency. It carries the not-official disclaimer and the health
score's sensitivity range, so a shared PNG keeps its uncertainty.

## D-034 The monthly job re-processes a window and opens a PR, it does not rebuild or auto-merge
A full rebuild takes hours and needs data that is not in git. The job refreshes the last 3 months
(late scenes can change them), merges every older published month back in, aborts if any table shrank,
and opens a pull request for a human to skim. Cost: gaps older than the window need a manual backfill
(`months` input). Tests and the site build run inside the job because PRs created with the default token
do not trigger CI.

## D-035 Basemap: OpenFreeMap vector tiles, on by default (supersedes the opt-in part of D-029)
OpenFreeMap needs no key or sign-up, serves OpenStreetMap data as vector tiles, and has a dark style for
dark mode and Positron for light mode, so the map now shows roads, places and context under the lake
layers. Visitors' browsers request tiles from tiles.openfreemap.org; a "Base map" switch hides it. If the
style cannot be fetched within 6 s the map falls back to a plain background so the data layers still
work. Attribution comes from the style (shown in the map's attribution control). OpenFreeMap is a
donation-funded service with no stated request limit; heavy traffic should self-host or switch provider via
`NEXT_PUBLIC_BASEMAP_STYLE_URL`.

## D-036 Satellite base map: EOX Sentinel-2 cloudless, opt-in, non-commercial terms
A three-way "Base map" choice (Map, Satellite, None) replaces the on/off switch. Satellite uses the EOX
Sentinel-2 cloudless 2025 mosaic (10 m, upsampled beyond zoom 14): the same kind of data Tidemark analyses,
no key needed. EOX's WMTS is free and open for non-commercial applications provided the attribution is
shown; Tidemark is a non-commercial research project, and commercial reuse of this site would need
EOX's terms checked or a different source (`NEXT_PUBLIC_BASEMAP_STYLE_URL` only swaps the vector style,
so a commercial fork must change the tile URL in LakeMap.tsx). Esri World Imagery was rejected because
it requires an ArcGIS licence. Satellite tiles are requested only after a visitor chooses Satellite, and
the UI states that the mosaic is a yearly composite, not the image behind the month being shown.

## D-037 UI pass: compact events, section navigation, readable charts on phones, automated a11y check
The flagged-events list made a lake page about 8,700 px tall. It is now a compact list (date, event, rain
context, evidence chip) showing the 8 most recent with "Show all", and the repeated validation notes moved
into one "What do the evidence labels mean?" disclosure. Lake pages gained a header action row (report
card, CSV) and an "On this page" jump list. Charts keep a 640 px minimum width and scroll sideways on small
screens instead of shrinking to unreadable text. Lake list cards show a sparkline and the health score
range; the methodology table uses colour-coded status chips (the status word is always present, colour is
supplementary). An axe-core scan (WCAG 2.2 AA) over every page in dark and light mode now runs in the test
suite; it excludes MapLibre's own canvas and controls.

## D-038 Three.js and GSAP: a 3D seasonal landscape and scroll motion, both optional enhancements
**3D:** each lake page has a "seasonal landscape": one bar per month, laid out by calendar month (left to
right) and year (back to front), height = open-water area, colour = data source. It shows the monsoon
cycle and the long decline at a glance, which a line chart shows less directly. It is a view of the same
numbers (not new data), scaled to each lake's own maximum and labelled as such, so lakes cannot be compared
by eye. Built with Three.js (one instanced mesh, render-on-demand, paused off-screen, fully disposed on
unmount). The library (~0.5 MB) is only fetched when the section nears the viewport. It is operable
without a pointer (arrow keys read months, buttons set the camera view), announces readings through an
aria-live line, and degrades to a message pointing at the chart and table when WebGL is unavailable.
**GSAP:** scroll-triggered reveals and number count-ups. Every animation runs inside a
`prefers-reduced-motion: no-preference` match, so with reduced motion (or before JS runs) content is simply
shown in its final state; the count-up exposes only the final number to screen readers. GSAP is not MIT:
it uses GSAP's own licence (free to use, see gsap.com/community-license); check it before any commercial
fork. Three.js is MIT.

## D-039 Home page interactivity: linked map and table, scrubbable trends, jump-to-event
Hovering or tapping a lake's water on the map shows its figure for the month in a card, and emphasises the
matching table row (and hovering a row emphasises the lake on the map). Each row has a trend line with a
marker at the selected month that can be dragged to change the month (pointer only; the slider remains the
keyboard and screen-reader control, so the trend is aria-hidden). Figures tween between months with GSAP and
expose only the final value to assistive technology. "Jump to a reported event" buttons are generated from
the validation set (events the satellite record hit or partly matched), and open the month with the lowest
or highest area inside the reported window, so they point at evidence rather than at hand-picked dates. The
side panel enters with a short staggered GSAP animation, skipped with reduced motion. No 3D on the home page:
the map is the main object and a second WebGL scene would cost load time without adding information.

## D-040 Lakes page: one shared-axis comparison chart, linked cards, GSAP Flip sorting
The three lakes differ hugely in size, so the page now leads with a comparison chart: hectares or share of
the (unofficial) OpenStreetMap outline, 2016-on / 5 years / 2 years, lakes toggled on and off (at least one
stays on). Lines differ by colour and dash pattern. The chart scrubs by pointer and by keyboard (arrows,
Shift for a year, Home/End), with a live text readout and a full table alternative. The cards share the
selected month with the chart, can be re-sorted (GSAP Flip glides them; skipped with reduced motion), and
each card's trend line is also a scrubber. The share-of-outline view carries a caveat that a small share can
mean a dry bed or built edge inside the outline, not only low water.

## D-041 "Social" without a backend: shareable state, previews, feed, embeds, and reports through GitHub
Tidemark has no server or user accounts, so social features use the web's own plumbing. **Shareable views:**
the home page keeps its state (month, lake, base map, lost lakes) in the URL hash and restores it on load; a
Share button uses the native share sheet and falls back to copying the link. **Link previews:** every lake and
the site get a 1200x630 PNG card drawn at build time from the real series (explicit `.png` routes, because
extensionless static files can be served with the wrong content type). **Monthly digest and Atom feed:**
plain-language updates per lake where every change is compared with the combined measurement uncertainty and a
change inside it is labelled "not a clear change"; sensor switches are flagged; flags are called candidates.
Feed dates come from the data month, not the build time. **Embeds:** `/embed/<lake>/` is a bare panel for an
iframe (no site chrome, not indexed) with a copyable snippet on each lake page. **Contributions:** GitHub issue
forms for dated, sourced events, observations and data problems; accepted events join the validation set with
their source link, so the community can strengthen (or weaken) the project's own checks. The page states what is
not accepted (unsourced claims, accusations beyond a source, personal data). Reports are public on GitHub and
need a free account; that is the cost of having no backend. The Supabase photo upload from Phase 8 remains the
richer path when a project is configured.

## D-042 Water stripes: each month against that lake's own usual for the calendar month
A "warming stripes" style picture of the lakes: one stripe per month, coloured by a robust z-score of the
month's area against the lake's median for that calendar month (1.4826 x MAD scale, the same idea as the
pipeline's anomaly flags), so the monsoon cycle is removed and a stripe means "unusual for this lake at this
time of year". The scale is diverging and colour-blind-safe (orange = drier, blue = wetter), gaps are hatched
rather than coloured, and the page says plainly that lakes are not comparable by colour intensity because each is
scaled by its own spread. The same drawing can be saved as a PNG poster with the caveat printed on it. It
is keyboard-readable (arrows, Shift for a year) with a worded readout.

## D-043 Listen: the record as sound, on request only
Each lake page can play its monthly record as music (about 14 s). Pitch follows open-water area on a pentatonic
scale spanning about three octaves, scaled to the lake's own range; timbre follows the data source (sine =
optical, triangle = optical plus radar, quieter square = radar only); a soft low tick marks each January; months
with no usable scene are silent rests, so no value is invented. It is a second, non-visual way to perceive the
same series, and it never starts by itself: an AudioContext is created only when Play is pressed, it stops on
tab hide or completion, and a volume control is provided. Screen readers are told "Playing" once rather than
every month (the on-screen readout is aria-hidden while playing) to avoid a stream of announcements.

## D-044 A research feature that reports a null result: rain response
New analysis, `tidemark-rain-response`: do wetter-than-usual months precede more water, and after what lag? It uses
seasonal anomalies (to remove the shared monsoon cycle), rank correlation at lags 0 to 3 months, and a moving-block
bootstrap interval, and calls a link "clear" only if the interval excludes zero. On this data nothing is clear for
any lake. The website says exactly that ("no clear link at monthly resolution"), lists untested possible reasons
rather than asserting a cause, and shows the intervals so the reader can see how wide the uncertainty is. The method
is checked on synthetic data (it recovers a planted lag and finds nothing in noise). Included in the monthly update,
so the answer is recomputed as data accrue. See docs/rain-response.md.

## D-045 Story mode: a guided tour built from the data, with its failures included
`/story/` is a scroll-driven tour: the map is pinned and follows the chapter in view (month and framing), driven by
GSAP ScrollTrigger. Chapters are generated from the data, not typed in: the record's own peak, each reported
water-level event the satellite record picked up (with the published source's link and publisher, from
`ground_truth.csv`), the foam events it failed on, and today. A partial match is titled as such ("Reported drained,
only partly seen") and never as a clean hit; a radar-derived peak carries a caveat; every chapter states how it is
known (satellite-only, matched, partly matched, failed validation). The story is plain headings and paragraphs, so it
reads without the map and with a screen reader, and the map is not interactive inside it so it never steals the scroll.
Inactive chapters are not faded (an earlier version failed AA contrast); the active one gets an accent edge.

## D-046 Jump-to palette and a "Then and now" swipe
Ctrl/Cmd+K (or the search button in the header) opens a jump-to box for every page and lake. It is a native modal
`<dialog>` (focus trap and Escape for free) with a labelled listbox and arrow-key selection; it adds no dependency
and loads no data beyond the lake names already in the page. Each lake page gets "Then and now": pick any two months
with a usable scene and swipe between their real open-water outlines, drawn from the same per-month extent files the
map uses, in one shared frame. Months with no usable scene are not offered, so nothing is interpolated. The sentence
under it applies the digest's uncertainty rule (a difference inside the combined uncertainty is "not a clear change")
and warns when the two months came from different sensors. A swipe hides the part of each outline under the other
side; the dropdowns and numbers carry the same information for anyone who cannot use the slider.

## D-047 Satellite-first lake explorer

The explorer opens on the 2025 EOX mosaic. A georeferenced Bengaluru overview is bundled with the site so the study area stays visible while higher-resolution tiles stream or if the tile host fails. Water masks use a translucent fill and a pale shoreline on imagery. The permanent imagery credit identifies the year separately from the observation slider. The street style loads when requested. Earlier shared month links with an implicit street basemap retain that view.

## D-048 Monthly imagery and wider lake coverage

One dated city scene keeps before/after comparisons spatially consistent across monitored and newly
mapped lakes. A local overview and contact sheet accompany on-demand detail tiles of the same scene.
The 2025 cloudless mosaic remains an explicit reference option. City directory entries support map
selection and sharing independently of the intensive per-lake measurement pipeline. Only monitored
lakes with published measurements appear in the area and health comparisons.

## D-047 A way to cite it
The data page has a "Cite this" section (APA and BibTeX, with copy buttons) and the repo has a `CITATION.cff`. The
author is "Tidemark contributors" rather than a named person, there is no DOI yet and the text says so, and the
citation names the month the data run through so a reader knows which version was used.

## D-048 Time-lapse of a lake's monthly outlines
Each lake page can play its real monthly open-water outlines in order, one frame per month in one fixed frame, with
a speed control and a keyboard-operable scrubber. Nothing is fetched until Play, Save or the scrubber is used. A month
with no usable scene is drawn empty and labelled, never filled in from its neighbours, and colour follows the sensor
(optical, fused, radar), which define water slightly differently. A month that has a recorded area but no outline file
is drawn empty and the page says how many. The frames can be saved as a WebM video using the browser's own canvas
recording; the button only appears where that is supported. No dependency was added.

## D-049 "The lakes in your month"
`/moment/` lets anyone pick a month since 2016 and see each lake as the record has it then: outline, area with its
uncertainty, sensor, how usual it was for that calendar month, and how it compares with the latest month (a difference
inside the combined uncertainty is called "about the same"). A month with no usable scene says so and notes that this is
not the same as dry. The month lives in the URL hash so a link shows the same moment; an out-of-range or malformed hash
falls back to the latest month. It is linked from the home panel, the footer and the Ctrl+K box.

## D-050 A month with no outline file is a dry month
The pipeline writes no polygon for a month measured at 0 ha. The outline views now treat that as an empty outline
rather than a failed download (it had made "Then and now" show a load error, and D-048's note about "a recorded area
but no outline file" was wrong: every such case was 0 ha).

## D-069 A glossary page
A plain-language /glossary/ defines the terms used on the lake pages and says what each warning does and
does not claim. The thresholds quoted for the "two satellites disagree" warning are read from the same
exported constant the warning uses, and a test checks the page against it, so the two cannot drift apart.
Linked from the footer and listed in the sitemap.
Each reason to be careful under "How do we know?" links to its entry.
It is also in the Ctrl+K palette.

## D-068 How was each month measured?
Each lake page shows every month of its record as a cell by source: photo, photo and radar, radar alone,
or nothing usable, with counts in words and a table. Shape and fill both change with the source so it
does not rely on colour. Months before the record starts are left blank, not shown as missing data.
It makes visible how much of a lake's record, mostly the monsoon, rests on radar, which defines water a
little differently from photos (see the method page).

## D-067 A feed for each lake
Each lake page has its own Atom feed (/lakes/<id>/feed.xml), advertised to feed readers and linked from
the page, so someone who follows one lake does not get the other two. Entries reuse the site-wide digest
lines (including the warning from D-062) and link to that month's evidence. Dates come from the data month,
never from build time, as in the site-wide feed.

## D-066 An "In short" summary on each lake page
Each lake page opens with a few sentences built only from analyses already on the page (latest figure
and its warning, rank against the same month, then-versus-recent answer), ending with the research
caveat, plus a copy button for the same words so it can be quoted with its caveats attached. It adds no
new claims and no model-written text; every sentence is a template filled from the data.

## D-065 Is there less water than there used to be?
Each lake page compares the first 36 months of the record with the latest 36, one calendar month at a
time so the seasons cancel. A calendar month counts as changed if its median moved by at least 10%;
"less" or "more" needs 75% of the months (at least 9 comparable) to agree, otherwise the answer is
"about the same" or "no consistent change". The comparison is repeated without the months carrying a
warning (D-062), and if the answer differs the page says it depends on them. The 10%, 75% and 36-month
choices are judgement calls. Regional rain for both windows is shown beside the answer, and the page
says these are two snapshots, not a trend, and say nothing about cause.

## D-064 A list of months to double-check
The data page lists, per lake, every month carrying a warning (D-062), each linking to that month in
"How do we know?" (via ?check=YYYY-MM). The page says an unlisted month is not thereby verified.
The CSV files are unchanged.

## D-063 Records and the same-month ranking mark doubtful months
A record or a ranking row that rests on a month carrying a warning (D-062) says so. The months are
not removed: dropping them would hide data on the strength of a flag that is itself unvalidated.

## D-062 A doubtful figure carries its warning with it
When a month's two satellites disagree (D-061), or its figure uses a hazy photo, the warning appears
beside the figure on the lake page, in the embeddable panel, in the share text, and in the monthly
updates and feed. The downloadable report card and the link preview images carry it too.
So do the home page readout and the lake cards, which link to that month's evidence.

## D-061 How do we know? A month with its working shown
Each lake page can open any month and show which satellite produced the figure, both readings, every
warning the data carries (haze, possible floating plants, radar only, one radar pass, stitched
sensors, zero area) and, on request, the Sentinel-2 photo cropped to the lake with the counted water
outlined. The sensors are called in disagreement when optical saw at least 98% of the lake, one
reading is at least 1.5 times the other and the gap is at least 5 ha; those cut-offs are judgement
calls. The photos are the roughly 50 m city images already in the site, so they show cover and shape,
not detail.

## D-060 Is that a lot for the time of year?
Each lake page ranks a month (the latest by default) against the same calendar month in other years.
Another year counts as clearly higher or lower only when the gap exceeds the two months' combined
uncertainty; otherwise it is "too close to tell". Years with no usable scene are named and left out,
and rows from a different sensor are marked. No percentile is given: about ten years is too few.

## D-059 Lake pages show how far the two satellites agree
Each lake page plots radar area against optical area for the same month. Only months where optical
covers at least 98% of the lake (the pipeline's own rule for an "optical" month) and is not flagged
hazy are compared. It reports the median gap, and says one sensor reads higher only with at least 10
months and 65% of them pointing the same way (both cut-offs are judgement calls). The passes are on
different days, and agreement is not validation; the page says both.

## D-058 The data page explains every CSV column
The data page has a table giving each column of the monthly CSV its unit, meaning and caveat (for example, that
`unc_ha` is a geometric bound and not a confidence interval, and that an empty area is "not measured" while 0 is
measured dry). Wording follows the pipeline docs. A test compares the table with the header of every CSV, so adding or
renaming a column without documenting it fails.

## D-057 Sitemap
The site publishes `/sitemap.xml` listing every public page and each lake page once. `lastmod` is the newest data
month, never the build date, so it only changes when the data does. A test checks that every listed address exists.
There is deliberately no `robots.txt`: crawlers read it only at the host root, and the site lives under the
`/TideMark` path of a GitHub Pages host, so one here would have no effect. Submitting the sitemap to a search console
is the owner's step.

## D-056 Printing and saving a lake page as PDF
A "Print or save as PDF" button on each lake page opens the browser's own print dialog, and a print stylesheet
removes the site chrome, maps, canvases and buttons, opens the "view as table" sections, and prints link addresses. A
print-only line carries the page address and the caveat (research estimate, open water only), so a printed copy never
loses its context. No PDF library or server: the browser does the work. Checked by emulating print media; a real
paper or PDF render has not been inspected on every browser.

## D-055 The footer says how current the data is
Every page footer states "Data complete through <month>", where the month is the newest one in which every lake has a
usable scene, and names any lake that is behind. It is computed from the series at build time, so it can never claim
more than the data holds, and a lake with no usable scene at all means no month is called complete. Months are added
once a month, after the month ends (D-051).

## D-054 Year-by-year ledger
Each lake page lists every calendar year with its average, peak and lowest month, and how many months were measured.
A month with no usable scene is left out of the average, never counted as zero; a measured 0 ha month does count. A
year with fewer than 9 measured months is marked "partial" (and its bar drawn lighter), because its average may lean
on the wetter or drier half of the year and should not be compared directly with a full year. This covers the first
and the current year of the record. Pure function with unit tests; no dependency.

## D-053 Records on each lake page
A short set of plain records per lake: fullest month, longest dry run, biggest jump up and biggest drop between
consecutive months, and how many months had a usable scene. Each says what it rests on. A month-to-month change only
counts if it is larger than the two months' combined uncertainty and both months have a usable scene (a gap month is
never bridged); a change across two sensors is flagged because it can partly be the sensors' different definitions of
water (on the current data, most of the biggest moves are of that kind, and say so). A dry run is only consecutive
measured-zero months, so a no-scene month ends it and the real spell may be longer. Month records link to the
"your month" page. Pure functions with unit tests; no dependency.

## D-052 The lake's year, as a wheel
Each lake page shows its calendar as a wheel (January at the top): the lowest-to-highest open water ever measured in each
month as a band, the typical (median) month as a line, and any single year laid over it. A month with no usable scene
is a gap in that year's line and "no usable scene" in the table, never a zero. The band rests on at most one
measurement per year, and the page says so, so it reads as what has happened, not what is possible. Static SVG with a
full table alternative and a one-sentence summary; no dependency.

## D-051 The monthly update stops at the last complete month
It used to include the current month. A run on 1 December 2026 therefore added a December with no scenes for any lake,
and the site tests failed (so no pull request was opened). An unfinished month would otherwise be published as a partial
figure or as "no usable scene", so the window now ends at the previous month.
