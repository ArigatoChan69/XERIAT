# Rain and lighting

Reviewed 2026-12-29. [Open-Meteo forecast API](https://open-meteo.com/en/docs) supplies current model precipitation at the simulated location. Confidence is high in the API contract and variable for a local shower. No user GPS or private key is needed. The [public terms](https://open-meteo.com/en/terms) restrict the free service to noncommercial use below 600 requests/minute, 5,000/hour and 10,000/day. Data is CC BY 4.0.

Opting in makes a direct browser request using Asia/Kuala_Lumpur. A rounded 0.1° cell and 15-minute cache reduce requests. The game transforms precipitation to an intensity target, then eases toward that target for visibility, tire grip and effects. The HUD identifies the source and model timestamp. A timeout or error switches to a labeled synthetic fallback. Changing weather mode is local.

[METMalaysia](https://www.met.gov.my/en/pendidikan/fenomena-cuaca/) describes heavy east-coast monsoon rain. Dynamic mode adds a small northern bias. It is a procedural sequence, independent of specific forecast dates. [Malaysia's public weather API](https://developer.data.gov.my/realtime-api/weather) is a future district forecast option. No radar, daily forecast or flood warning is presented.
