# Runtime reference

## Ownership

```mermaid
flowchart LR
    UI[HTML controls] --> Main[TypeScript loop]
    Main --> Rust[Rust via WASM]
    Rust --> Main
    Main --> GL[Three.js WebGL 2]
    Main --> Mix[Web Audio]
    Main <--> Store[Browser localStorage]
```

## WebAssembly boundary

```mermaid
sequenceDiagram
    participant A as Animation callback
    participant V as Drive instance
    A->>A: Accumulate up to 250 ms
    loop Each available 1/60 second
        A->>V: Inputs, gear, slope, curvature, wetness, assist
        V-->>A: Metres advanced along corridor
        A->>V: Read speed, fuel rate and contacts
    end
    A->>A: Render and update sound
```

No serialization inside the tick. Scalar wasm-bindgen calls are used. The accumulator cap means that very slow rendering can slow simulated time. Render interpolation and a physics worker are open.

## Route streaming

```mermaid
flowchart LR
    M[Overview and maneuvers] --> P[Neighboring 10 km packs]
    P --> F[Local frame]
    F --> G[Indexed road strips]
    F --> I[Instanced trees]
    F --> T[Local traffic]
    F --> D[Release old meshes on recenter]
```

Progress s is metres along the router line. A positive lateral offset moves right. Headings increase clockwise in radians. Road pack rows carry longitude, latitude, smoothed height, heading and curvature. See [road contract](research/road-network.md).

## Offline processing

```mermaid
flowchart LR
    O[OpenStreetMap] --> R[OSRM steps and line]
    O --> P[Overpass facilities]
    R --> S[Sample per 5 m]
    E[Mapzen AWS terrain] --> S
    S --> G[Grade and heading filters]
    P --> L[Proximity match]
    G --> L
    L --> J[Manifest and packs]
    J --> V[Continuity checks]
```

## Vehicle

```mermaid
flowchart LR
    S[Trim JSON] --> B[Rust build script]
    B --> C[Compiled parameters]
    C --> M[RPM target and CVT ratio]
    M --> F[Torque to wheel force]
    F --> A[Front load and grip cap]
    Steer[Bicycle model] --> A
    A --> V[Drag, grade and brake update]
    V --> D[Speed, yaw and progress]
    M --> U[Fuel rate]
```

## Weather

```mermaid
flowchart LR
    GPS[Simulated location] --> Cell[Cell cache]
    Cell -->|miss| API[Open-Meteo]
    API -->|success| Data[Current precipitation]
    Cell -->|fresh| Data
    API -->|error| Fallback[Labeled dynamic mode]
    Fallback --> W[Smoothed wetness]
    Data --> W
    Manual[Presets] --> W
    W --> Visual[Rain and visibility]
    W --> Grip[Grip and traffic]
    W --> Sound[Noise layers]
```
