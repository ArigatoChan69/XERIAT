![XERIAT on the campus approach](docs/media/xeriat-banner.webp)

# XERIAT · The Road Home.

[![Build and deploy](https://github.com/ArigatoChan69/XERIAT/actions/workflows/pages.yml/badge.svg)](https://github.com/ArigatoChan69/XERIAT/actions/workflows/pages.yml)
[![Original code MIT](https://img.shields.io/badge/code-MIT-d7a64f)](LICENSE)
[![Map ODbL](https://img.shields.io/badge/geodata-ODbL-64978d)](THIRD_PARTY_LICENSES.md)

**[Play in your browser](https://arigatochan69.github.io/XERIAT/) · [Route map](https://arigatochan69.github.io/XERIAT/#map) · [Watch gameplay with audio](docs/media/gameplay-preview.mp4)**

It’s 5:30 PM at Politeknik Port Dickson. Pick up the keys, pass the campus gate and head north to Kota Bharu. Choose the direct journey or the detour through KLCC. Created by **Marzuki**.

**v0.1.0 · First playable release.** The complete route distances are available to drive. The road follows smoothed map data within a procedurally illustrated world. This early build has known scenery, traffic, control and performance limitations. See the [acceptance checklist](ROADMAP.md).

![Gameplay recorded in Chromium](docs/media/gameplay-preview.webp)

## Your first drive

Use desktop Chrome or Chromium with WebGL 2, hardware acceleration, audio and a keyboard. Choose **New journey → Start engine**. The car starts in D with lane assist enabled. Ease on W and slow down before bends. Lane assist steers toward the lane without controlling speed. A checkpoint near the destination lets you try arrival without driving the whole corridor. A new departure replaces the selected local save slot.

| Route | OSRM distance | Routing estimate | Selection |
|---|---:|---:|---|
| Scenic KL | 533.940 km | 7 h 06 min | Jalan Ampang and Persiaran Petronas |
| Practical | 530.782 km | 6 h 59 min | Direct router selection |

The [route report](docs/research/route-analysis.md) covers the E29, E2, E37, E33, E8, 34 and 8 corridors, including connections at Bentong and Gua Musang. The destination is a mapped approach beside Istana Jahar. 1:1 describes chainage. The optional 1:5 setting advances five route metres per metre driven. It changes bend shapes, travel time and fuel needs.

| Campus | Driver view |
|---|---|
| ![Campus departure](docs/media/port-dickson.webp) | ![Right-hand driver](docs/media/cockpit.webp) |
| **Kuala Lumpur** | **Karak mountains** |
| ![City](docs/media/kuala-lumpur.webp) | ![Mountain](docs/media/mountain-road.webp) |
| **Monsoon** | **Night express** |
| ![Rain](docs/media/monsoon.webp) | ![Night drive](docs/media/night-driving.webp) |

## Garage

| Malaysian model | L × W × H (mm) | Kerb | Power / torque | 0–100 published → simulated |
|---|---|---:|---:|---:|
| 2020 Honda Civic FC 1.5 TC-P CVT | 4648 × 1799 × 1416 | 1327 kg | 127 kW / 220 Nm | 8.20 → 8.30 s |
| 2022 Perodua Myvi 1.5 AV D-CVT | 3895 × 1735 × 1515 | 1025 kg | 76 kW / 137 Nm | 10.20 → 10.22 s |

See [specification evidence and estimates](docs/research/vehicle-specifications.md), [vehicle data](src/cars.json) and [calibration results](docs/benchmarks/calibration.txt). Starting speed, grip, load and controller differ from road testing. The reported acceleration fit is calibration against two published targets. It does not validate the entire model.

## Feature status

| System | Status and evidence | Limits |
|---|---|---|
| Route | Two routable lines, 14 selectable starts each, 5 m samples, [four controller runs](docs/benchmarks/traversal.txt) | One directed corridor per route. Free drive removes toll accounting. Side roads and rerouting remain open. |
| Rust / WASM | 60 Hz, effective CVT, torque, braking, fuel, grade and combined grip | Simplified front drive, roll and bicycle model |
| Presentation | Original unbadged procedural vehicles, cockpit and eight camera choices | Stylized materials and interiors, no reflective mirrors or free flight |
| Journey | Balik Kampung, night and monsoon options, contact counters, toll and service events, three local saves | Approximate prices and facilities. No animated toll queue or full station forecourt |
| Traffic | Left-hand flow, oncoming vehicles, motorcycles, lorries and buses | Local gap control, no intersection AI or lane changes |
| Environment | Local solar approximation, wet surfaces, wipers, Open-Meteo and dynamic fallback | Limited regional art, no detailed bridges or flood simulation |
| Audio | Engine harmonics, load, wind, rain, turbo, indicator and horn through Web Audio | Synthetic mix and single master volume |
| UI | Garage, local trip journal, map, settings, telemetry, key rebinding | Bahasa Melayu coverage is partial. Gamepad support is unverified. |

## Controls

| Keys | Function |
|---|---|
| W A S D or arrows | Throttle, left, brake, right |
| Space / E / G | Hold parking brake, toggle engine, cycle P R N D S at rest |
| Q / R / F | Left, right, hazards |
| L / K / V / B | Lights, high beam, wipers, horn |
| C / H | Change camera, hide HUD |
| Mouse drag / wheel | Rotate and zoom in garage or orbit camera |
| M / N / P or Esc | Map, navigation, pause |
| J / Z | Toggle lane assistance, recover to lane |
| T / F3 | Engineering data, rendering statistics |
| X | Stop near a marked service, use E to switch off and press X. At empty, request 3 L assistance. |

Fuel and toll prices are manual estimates. Change refill quantity and prices under Settings. The Myvi needs fuel on a long run. Save before leaving the page or export from Journal. Progress is specific to the browser profile and site. Clear site data only after exporting. No accounts or cloud sync.

## Build and verify

Tested locally with Node 22.23.3, npm 10.9.9, Rust 1.99.0 and wasm-bindgen CLI 0.2.130. Node 22.12+ and current stable Rust are recommended. The game runs from static files. The committed route packs remove the need for online preprocessing.

```sh
git clone https://github.com/ArigatoChan69/XERIAT.git
cd XERIAT
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130 --locked
npm ci
npm run dev
```

To serve a production build and run the test suite, use separate shells for the server and browser tests.

```sh
cargo fmt --check
cargo clippy --all-targets --locked -- -D warnings
npm test
npm run build
npm run lint
node tests/traverse.mjs
python3 -m http.server 5173 --directory dist
```

```sh
export CHROME=/usr/bin/chromium
npm run smoke
node tests/benchmark.mjs
```

Python 3 is required for data validation. Optional data refresh needs NumPy and Pillow. Browser tests accept a URL environment variable. Capture with tests/photos.mjs and tests/showcase.mjs after creating .cache, then run bash tools/encode.sh with FFmpeg installed. Serve over HTTP with application/wasm. No cross-origin isolation required.

## Performance and architecture

The 960×540 Potato preset measured **2.19–6.18 FPS** in ten brief software-rendered scenarios on this Linux AMD EPYC VM using Chromium 156 and SwiftShader. The 30 FPS integrated GPU goal remains unverified. Reported JavaScript heap snapshots spanned 11.2–24.9 MiB. WASM linear memory was 1.125 MiB. Neither includes GPU memory. The public menu transferred 318 kB before two deferred fonts, about 356 kB including them (1.01 MB decoded). [Benchmark method](docs/research/performance-targets.md) · [JSON](docs/benchmarks/chromium.json) · [CSV](docs/benchmarks/chromium.csv)

The browser loads only a local group of route packs. Rust runs a fixed-step vehicle model via wasm-bindgen. Three.js builds local geometry, reuses traffic and streams a moving frame. Optional live weather queries Open-Meteo at the simulated coordinates and labels missing data as simulated. [Six architecture diagrams](docs/architecture.md) · [Weather](docs/research/weather-system.md) · [Map processing](docs/research/road-network.md)

| Directory | Responsibility |
|---|---|
| src | Rust core, vehicle configuration, TypeScript runtime, graphics, UI and audio |
| tools | Geographic processing, validation and media encoding |
| data/routes | ODbL GeoJSON and feature associations |
| public | Deployable route packs and license notices |
| tests | Browser tests, traversal, benchmarks and recording |
| docs | Research, diagrams, measurements and captures |

## Credits

**Marzuki** · Every kilometre tells a story.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. OSRM routing and Mapzen terrain via AWS. Weather by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Original work under [MIT](LICENSE). See [third-party terms](THIRD_PARTY_LICENSES.md), [source register](docs/research/data-sources.md), [contributing](CONTRIBUTING.md), [security](SECURITY.md) and [release notes](CHANGELOG.md).

Independent game. No manufacturer, road authority, school or government endorsement. Vehicle behavior is uncertified. Never use this game as real-world navigation.
