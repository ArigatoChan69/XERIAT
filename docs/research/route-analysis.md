# Choosing the corridor

On 29 December 2026, [OSRM car routing](https://project-osrm.org/docs/v5.24.0/api/) over [OpenStreetMap](https://www.openstreetmap.org/copyright) returned two complete routes. [Reproduction queries](../../tools/fetch.py) request full WGS84 shape, maneuver steps and node annotations. Network distances are router measurements rounded to the nearest metre for gameplay. Estimated durations exclude live congestion and game stops.

| Journey | Router distance | Model time | Distinction |
|---|---:|---:|---|
| Practical | 530,781.6 m | 25,165.1 s | Direct router selection |
| Scenic KL (default) | 533,939.8 m | 25,539.6 s | Additional via near the Petronas towers, routed on Persiaran Petronas |

## Endpoints and confidence

[Campus polygon 902513544](https://www.openstreetmap.org/way/902513544), [outbound service driveway 602465795](https://www.openstreetmap.org/way/602465795) and [connecting way 602465793](https://www.openstreetmap.org/way/602465793) support a starting point at 101.862138 E, 2.442279 N. The route joins Jalan Politeknik about 92 m later. This is a mapped driveway. Public gate hours, access and the actual guardhouse position remain unverified.

The router snapped the destination by [Istana Jahar](https://www.openstreetmap.org/way/157569287) to 102.237102 E, 6.131467 N after Jalan Istana. No claim of visitor parking access. Geometry confidence is high for connectivity in this graph, moderate for current roads. Both endpoints and all derived geographic data are ODbL 1.0.

## Driving sequence

The route uses the Port Dickson approach and 219, E29 toward Seremban, E2 north, E37, the capital, DUKE E33, Ring Road 2, E8 toward Bentong, then the Bentong bypass, 34 and 8 toward Kelantan. It runs near Raub and Kuala Lipis, through the Gua Musang corridor and the Kuala Krai and Machang approaches. The final urban section passes Jalan Sultan Ibrahim, Jalan Temenggong and Jalan Istana. A checkpoint named after a town denotes its vicinity along this route.

The [manifest](../../public/routes/manifest.json) lists maneuver chainages, references, service events and checkpoint positions. The [scenic](../../data/routes/scenic.geojson) and [practical](../../data/routes/practical.geojson) lines preserve raw geometry. The in-game line follows a smoothed interpretation described in [road generation](road-network.md). Complete junction footprints, toll tariffs, bridge names, posted limits and administrative crossings await a way-level audit. No posted speed limits are inferred from road class.
