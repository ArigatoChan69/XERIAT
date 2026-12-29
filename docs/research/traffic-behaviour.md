# Traffic

Researched 2026-12-29. [Intelligent Driver Model background](https://traffic-simulation.de/info/info_IDM.html) informed separation and desired speed. Reference only. No source code copied. Conceptual confidence high, numerical calibration low. No empirical Malaysian headway distribution is assumed.

Cars keep left using an offset from the directed corridor. Oncoming traffic uses the right side. Vehicles reuse local positions outside the near field. Lane leaders, desired gap, curvature, weather and vehicle index influence speed. Player contacts reduce speed and record a hit with a cooldown. Motorcycles filter near the verge. These are approximate behaviors. No full IDM, MOBIL, route choice, safe overtaking, intersection negotiation, signal control, bus timetable or verified regional density data is shipped.
