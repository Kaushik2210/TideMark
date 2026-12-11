# Tidemark

Open-source tracking of the extent, health and encroachment of Bengaluru's lakes from free
satellite data (Sentinel-1/-2, 2016 to present).

> **Research project, not an official assessment.** The site identifies its published sources and
> reports uncertainty for satellite estimates. Bloom and foam outputs are *candidates*.
> Lake outlines are for research and exploration.

The [live site](https://kaushik2210.github.io/TideMark/) includes the lake atlas, dated satellite
imagery, time-lapses, and monthly water-extent records for three lakes. The
[monthly workflow](docs/automation.md) prepares data changes for review in a pull request.
Citizen photo uploads require a [configured Supabase project](docs/moderation.md).
See [validation results](VALIDATION.md) for water extent and limitations of the experimental
foam, floating-mat and chlorophyll indicators.

## What is on the site

- **Map** with a 2016-to-now time slider, before/after comparison and a layer of lost ("ghost") lakes.
- **How do we know?** Any month with its working shown: which satellite, both readings, reasons to doubt it, and the
  photo with the counted water outlined. Figures the data gives reason to doubt carry a warning everywhere they appear,
  and are [listed with the data](https://kaushik2210.github.io/TideMark/data/#check-h).
- **Reading a month fairly:** it is ranked against the same month in other years, radar is plotted against optical,
  and records, a year-by-year ledger and a seasonal wheel put it in context.
- **Lake pages:** experimental health score, area and rainfall charts, flagged candidate events, a report-card image,
  [Then and now](https://kaushik2210.github.io/TideMark/lakes/bellandur/#tn-h) swipe, a time-lapse you can save as
  video, a seasonal 3D landscape, a play-it-as-sound view and a rain-response analysis
  ([method](docs/rain-response.md)).
- **[Your month](https://kaushik2210.github.io/TideMark/moment/):** every monitored lake in any month since 2016.
- **[The story](https://kaushik2210.github.io/TideMark/story/):** a guided tour built from the data, failures included.
- **Open data:** downloads, an Atom feed of monthly changes, embeddable panels and a [citation](CITATION.cff).
- **Ctrl+K** jumps to any page or lake.
- **Citizen photos** (moderated, never auto-published) need a [configured Supabase project](docs/moderation.md).

## Preview

Varthur Lake, largest vs smallest observed open-water extent (research estimate, unvalidated):

![Varthur Lake: two maps showing mapped water extent in its largest and smallest observed months](docs/media/varthur/before_after.png)

More images and 2016-2026 time-lapse videos for each lake are in [docs/media](docs/media/README.md).

Encroachment candidates (Bellandur): water that was usually present in 2016-2018 and is almost never
present now, against built-up references. No lake shows water replaced by buildings in this data
(details and limits in [docs/encroachment.md](docs/encroachment.md)):

![Bellandur Lake: early and recent water frequency, and lost water against built-up references](docs/media/bellandur/encroachment.png)

## Repository layout

| Path | Purpose |
| --- | --- |
| `pipeline/` | Python 3.11 package `tidemark`: registry, scene selection, water masks, metrics |
| `pipeline/config/lakes.yaml` | Lake list. Adding a lake is a config change |
| `data/` | Derived outputs (CC BY 4.0, see `LICENSE-DATA.md`) |
| `validation/` | Ground-truth events and validation results |
| `web/` | Next.js static site |
| `docs/` | Methodology notes |
| `.github/workflows/` | CI, deploy and monthly data refresh |

Key documents: [DATA_SOURCES.md](DATA_SOURCES.md), [DECISIONS.md](DECISIONS.md),
[LICENSE](LICENSE) (MIT, code), [LICENSE-DATA.md](LICENSE-DATA.md) (CC BY 4.0, data).

## Quick start (pipeline)

Requires [uv](https://docs.astral.sh/uv/) (it provisions Python 3.11).

```powershell
cd pipeline
uv venv --python 3.11 .venv
uv pip install --python .venv/Scripts/python.exe -e ".[dev]"
.venv/Scripts/python -m pytest
.venv/Scripts/tidemark-registry discover "Bellandur|Bellanduru"   # find OSM candidates
.venv/Scripts/tidemark-registry build                              # writes data/lakes.geojson
```

Copy `.env.example` to `.env` for optional settings. Never commit `.env`.

## Licences

Code: MIT. Derived data: CC BY 4.0, with OpenStreetMap-derived geometry remaining under ODbL.

### Explore more lakes by satellite

[Explore Agara Lake](https://kaushik2210.github.io/TideMark/#lake=relation-8469370&base=monthly)
or use **Find a mapped lake** to choose another water body. Monthly imagery shows one actual
Sentinel-2 acquisition, including any clouds, with a link to the source scene. The time slider
and contact sheet change the image. The separate 2025 mosaic is available for geographic context.
The [Bengaluru lake atlas](https://kaushik2210.github.io/TideMark/lakes/#atlas) searches mapped names
and aliases in English and Kannada where available. It includes 598 mapped water bodies and a
published list of 206 custodian records that overlaps the map inventory. Monthly water measurements
and experimental health scores are available for Bellandur, Varthur and Ulsoor. See
[coverage and provenance](DATA_SOURCES.md#mapped-water-bodies).
