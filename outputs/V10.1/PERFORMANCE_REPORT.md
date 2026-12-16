# V10.1 performance measurements

Actual local measurements: Node24.16.0, Playwright1.65.2, native Chrome159.0.8154.107, 1440×900 CSS viewport, DPR2. Each matched group uses three fresh browser contexts and original face14474. The final AFTER benchmark ran serially after correctness and recovery work. No 240-configuration ensemble is requested by these interactions.

## Matched observations

Values below are medians in milliseconds unless bytes are specified. Raw samples and the exact instrumentation are retained in [BEFORE](../../validation/v10.1/before/matched-performance.json), [AFTER](../../validation/v10.1/after/matched-performance.json) and `tools/v101/benchmark.cjs`.

| Workload | V10.0 | V10.1 |
|---|---:|---:|
| First actual scene render return | 456.6 | 313.5 |
| First reference-map render return | 674.4 | 499.4 |
| Same Persistence button action → render return | 131.4 | 75.2 |
| Same Uncertainty button action → render return | 114.4 | 64.8 |
| Same Monitoring button action → render return | 130.7 | 65.2 |
| Same face14474 API selection → evidence DOM, cold | 9.1 | 13.0 |
| Same selection → evidence DOM, cached | 2.3 | 4.5 |
| Identical original API, 2026/2046 daily pair, cold | 566.1 | 496.9 |
| Identical original API, 2046/2046 daily pair, cold | 285.1 | 247.9 |
| Original daily API, cached | below clock resolution | below clock resolution |
| Main V8 heap after ordinary interactions, bytes | 18,806,344 | 19,768,072 |

All six matched scientific-history requests reproduce the BEFORE Float32 series hashes exactly. Configuration is ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1 / α0.15 β0.20 θ0.40. The original algorithm is unchanged. These small local samples do **not** establish a causal speedup: startup, scheduling, JIT and cache conditions can vary. In particular, a recorded0ms cache duration means below the measurement clock resolution, not zero cost.

The main V8 observation rises by961,728 bytes (about0.92MiB). It is not total application memory: workers, GPU heaps and unreported external ArrayBuffer stores are excluded. Ordinary contexts contain one scientific worker. Repeated-map geometry/texture/object counts remain bounded in the native validation; annual chunks retain an eight-entry LRU and selected daily results a32-entry cache.

## New interaction measurements

There are no equivalent V10.0 controls; their baseline is **not available**, rather than estimated. Period and classification timings start at the actual native `input` event and end after the corresponding actual renderer return. Uncertainty timings include Playwright actionability/click overhead and two-frame observation, so they are a different measure.

| V10.1 operation | Median ms | Samples |
|---|---:|---:|
| Reference/future slider input → map render return | 29.2 | 6 endpoints across3 contexts; range28.0–44.0 |
| Top10 classification input → map render return | 28.9 | 3; range27.9–30.3 |
| Model source action → render return | 64.8 | 3 |
| Scenario source action → render return | 64.3 | 3 |
| Parameter source action → render return | 64.3 | 3 |
| Time source action → render return | 64.3 | 3 |
| Threshold source action → render return | 65.0 | 3 |
| Year2026 input → archived annual-chart marker DOM | 0.7 | 3 |
| Same year input → completed original-worker daily record | 255.1 | 3 |
| Ordinary one-year daily chart after cold face selection | 264.7 | 3 |
| Ordinary one-year chart after cached reselection | 4.5 | 3 |

The V10.0 ordinary selection automatically completed a **two-year** paired chart (median672.1ms cold /2.6ms cached). V10.1 normally opens a **one-year** selected history and defers the optional legacy pair until requested. Those ordinary chart numbers describe different UI workloads and are not used to claim a scientific-engine improvement. The separate original-API paired workloads above provide the matched recurrence comparison.

Precomputed period/class/source controls recolor existing face arrays without engine execution. The new native workflow test counts worker messages while exercising those controls. Daily date/brush changes reuse the loaded selected-face history and leave the pooled building map unchanged. The annual marker timing is a DOM observation, not a claim that a complete raster chart reached the physical display in0.7ms.

## Delivery and method limits

The new manifest is about1.05MB and its two initial supporting binary maps total1.50MB. The21-year annual archive totals19.51MB but is loaded only in512-face chunks; an initial full chunk is338,944 bytes. Existing V10 reference arrays are reused rather than duplicated. The browser does not automatically download the full raw ensemble gzip or full-face daily histories. Exact byte counts and source hashes are in [interaction-manifest.json](interaction-manifest.json).

These observations use a local static server under the actual repository subpath. They exclude WAN delivery, cold remote CDN behavior, physical screen-photon timing and complete OS memory. API face selection is explicitly distinguished from pointer picking, which is tested functionally in the actual workflow suite.

The first optional control benchmark incorrectly pressed End on a slider already at100, so no input event was generated. That harness attempt is preserved; the final harness reads the initial native value and chooses the opposite endpoint. Production code and scientific assertions were unchanged. Two retained correctness timeout attempts also remain visible in [recovery.json](../../validation/v10.1/after/recovery.json). A localized retained temporal-comparison Node timing outlier (2,021.9s versus27.6s BEFORE) is recorded without guessing its host cause; passed scientific checks were not rerun to erase that observation.
