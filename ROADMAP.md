# Release checklist and handoff

## v0.1.0 · playable foundation

- [x] Verify the GitHub account, isolate the project and commit dependency locks.
- [x] Resolve two OSRM itineraries and generate ODbL route packs with height, maneuver, service and checkpoint data.
- [x] Run Rust tests and full-length headless WebAssembly controller passes on both cars and both routes.
- [x] Implement original procedural exteriors, right-hand cabins, audio, driving views and local traffic.
- [x] Implement rain, wipers, day and night, a live-weather option and a labeled fallback.
- [x] Implement local save slots, backup, export/import, fuel management and an arrival summary.
- [x] Exercise both cars, braking, steering, cockpit, monsoon, audio, save/resume and arrival in Chromium.
- [x] Capture 13 images and a six-shot gameplay preview, collect ten short Potato benchmarks and deploy via GitHub Pages.

## Acceptance still open

These are requirements for the complete simulator. A working v0.1.0 is the first public milestone.

- [ ] Confirm the actual public campus gate and arrival parking. Audit lane count, width, direction, speed limits, regional boundaries, bridge decks, tunnels, intersections, roundabouts, ramps, exits, toll lanes and all fuel/rest facility access against current survey data. Add side roads and graph-based rerouting.
- [ ] Preserve local bearings through very sharp corners, remove scenery overlap and regenerate compression around important junctions. Validate visibility of the three KL landmarks and the full playable surface across weather and graphics presets.
- [ ] Replace repeated buildings and vegetation with region-specific assets, add water crossings, agriculture, detailed kampung, heritage architecture, power infrastructure and a faithful arrival scene.
- [ ] Validate estimated specs and tire curves, refine suspension, brake balance, ABS, steering and transmission calibration. Add accurate multi-LOD silhouettes, reflective mirrors, instruments, interior controls and lighting. Ground-truth fuel economy and coast-down.
- [ ] Expand audio to spatial pass-bys, air brakes, switches, cabin responses, radio and environmental layers. Complete precipitation occlusion, actual wiper masks, wet reflections, lightning, fog and cloud effects.
- [ ] Add lane changing, overtaking, signals, merges, queues, route choices and calibrated local demand. Improve contact geometry, eliminate nearby recycling and check AI deadlocks.
- [ ] Implement walk-in or drive-in service detail, pump alignment, queues, actual toll rates where sourced, richer trip statistics, replay, photo journal, adjustable driver seat and full Bahasa Melayu. Test controller vibration, conflicts in key remapping, save corruption and context recovery.
- [ ] Measure on physical integrated graphics, Firefox and Safari. Profile shader costs, rebuild stalls and memory over complete rendered journeys. Add interpolation, progressive LOD, background decoding, input latency and GPU timer tests. Validate all presets and automated regression thresholds.

## Resume here

Start from the v0.1.0 tag and follow the README setup. Run npm test, npm run build, node tests/traverse.mjs, then the production smoke test. Inspect the recorded results under docs/benchmarks. The next focused change should address the forest cost and road fidelity together.

1. Reproduce checkpoint 8 on the scenic line at 960×540. Capture F3 data before and after replacing distant crowns with clustered instances in src/world.ts. Preserve the current near-road silhouettes. Re-run tests/benchmark.mjs and report both software and physical GPU results separately.
2. In tools/route.py retain OSM way IDs and segment metadata in a side table. Add a crossing-level fixture on E8. Keep runtime indices compatible with src/route.ts or explicitly version the save format. Replace road-class lane guesses with audited way tags.
3. Replay the four fixed-step test drives. Follow with a browser controller that exercises refueling, traffic and every recenter. Save the first failing chainage, route, camera, seed and weather. Only mark full route acceptance after those runs and visual inspection.
