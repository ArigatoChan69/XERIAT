# Data register

All external sources were accessed on 2026-12-29. The links below cover observation method, confidence and reuse. Read the [third-party notices](../../THIRD_PARTY_LICENSES.md) before redistributing.

| Source | Use and method | Confidence and license |
|---|---|---|
| [OSM](https://www.openstreetmap.org/copyright), [Nominatim](https://nominatim.openstreetmap.org/), [Overpass](https://overpass-api.de/), [OSRM](https://router.project-osrm.org/) | Driveway, landmarks, points, route and measured network lengths. [Route details](route-analysis.md) | Moderate to high, ODbL. [Attribution guidance](https://osmfoundation.org/wiki/Attribution_Guidelines) |
| [AWS Mapzen Terrain](https://registry.opendata.aws/terrain-tiles/) | Filtered ground samples along both lines, approximate road grade | Moderate at regional scale, low per roadway. [Attribution and constituent licenses](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| [Vehicle references](vehicle-specifications.md) | Published model specifications, trim and calibration anchors | High for dimensions, low for fitted constants. Copyrighted references, facts only |
| [Weather references](weather-system.md) | Optional API readings and monsoon context | Model estimates, CC BY 4.0 for Open-Meteo, METMalaysia reference only |
| [IDM](https://traffic-simulation.de/info/info_IDM.html) | Design reference for local car following | Low for unmeasured local parameters, no copied assets |
| [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) | Static distribution through GitHub Actions | High for workflow behavior, reference only. Monitor bandwidth and size before adding content |

Alternatives include [Geofabrik Malaysia](https://download.geofabrik.de/asia/malaysia-singapore-brunei.html) for offline way metadata and a self-hosted router for variants. The two one-off routes and compact corridor database keep maintenance small. No scraped commercial map content or street-view imagery is present.
