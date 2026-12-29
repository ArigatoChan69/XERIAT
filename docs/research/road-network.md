# Network and coordinate contract

Retrieved 2026-12-29. See [data register](data-sources.md) for terms. OSM geometry is **DERIVED**, with moderate geographic confidence. No part is classified **SURVEYED**.

1. Fetch full OSRM geometries and [Overpass](https://overpass-api.de/) feature centres once. The release ships the derived data. Ordinary builds make no map requests.
2. Measure adjacent WGS84 longitude and latitude differences in metres with a cosine correction. Normalize cumulative distance to the router total. Interpolate at 5 m increments. Unwrap and filter heading with a Hann window to reduce lane discontinuities.
3. Sample [Mapzen Terrarium](https://registry.opendata.aws/terrain-tiles/) at zoom 10, decode RGB heights, smooth the profile and constrain changes to 0.43 m per 5 m. Terrain heights are **APPROXIMATED**. This is a coarse ground model without road-deck measurements. The scenic overview reaches about 605 m.
4. Store 2,000 samples per 10 km transport pack as longitude, latitude, height in metres, heading in radians clockwise from north and clipped curvature in inverse metres. Manifest overview spacing is 500 m. Steps contain distance, name, ref, maneuver and modifier. The full POI candidate tables include source object IDs.
5. Cache neighboring packs. Build a moving local frame with x east, y up and negative z north. Integrate bounded heading changes into short strips and dispose old geometry. Clamp local curvature to 0.08/m so very sharp turns differ from the input. Progress follows metric chainage, even where the visual centerline drifts. Compressed mode samples every 25 m for 5 m driven. It cannot preserve every turn.
6. **PROCEDURAL** road strips use two or four lanes by broad road class. Only the ordered route is traversable. Crossing lines never add graph edges. Cross streets, deck separation, merging, shoulders, widths, grade and signs lack survey validation. At switchbacks nearby scenery or terrain can intersect. Directional access and physical facility alignment are **UNVERIFIED**.

## Refreshing data

Use Python 3, NumPy and Pillow. From the repository root run the following only when refreshing source data. Respect the [OSRM demo policy](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server) and Overpass usage rules. Use self-hosted endpoints for repeated generation. Snapshots can change, so review diffs before publishing.

```sh
python3 tools/fetch.py
python3 tools/poi.py
python3 tools/tiles.py
python3 tools/route.py
python3 tools/validate.py
```

The cache is local. POI queries select fuel, service and toll features. The generator filters nearest sampled road nodes at 145, 300 and 55 m respectively and spaces events to avoid repeats. Proximity can include opposite-carriageway facilities. Rates and retail prices are editable gameplay estimates. Use the included ODbL database to reproduce the released build.
