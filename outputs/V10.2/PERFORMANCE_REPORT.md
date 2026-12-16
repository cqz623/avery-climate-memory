# V10.2 measured performance

All reported values are actual local native Chrome159.0.8154.107 observations at1440×900 CSS pixels/DPR2. Correctness finished before the isolated final performance run. The benchmark source guard remained unchanged. There were three fresh contexts per ordinary workload; the full tour and continuous loop were observed in the third context. No browser encoder or other scientific/browser job ran concurrently.

These CPU/DOM/renderer-return measurements distinguish input-to-completed target rendering from changing a slider label. They do not measure WAN latency, GPU completion or physical screen-photon presentation. Native screenshot tests separately verify the actual raster. The numbers do not establish a causal optimization, particularly where V10.1 has no equivalent full-building animation.

## Matched retained V10.1 workloads

Medians of three samples in milliseconds. Identical face14474, original worker, configuration and scientific APIs are used before and after; history arrays have identical SHA-256. A bridge API face selection is not pointer latency.

| Matched workload | V10.1 before | V10.2 after |
|---|---:|---:|
|First scene|335.6|313.8|
|First archived reference map|537.2|515.4|
|Original face14474 evidence, cold|10.8|10.5|
|Original face14474 evidence, cached|4.4|4.1|
|Original local annual chart, cold|268.0|261.3|
|Original local annual chart, cached|4.4|4.1|
|Original2026/2046 history API, cold|509.5|497.3|
|Original2046/2046 history API, cold|258.1|247.8|

The original detailed chart/UI and the new full-building research chart are distinct workloads. Archived native-button map changes, pointer selection and Advanced Simulation timings are also retained in the separate interaction benchmark; they are not combined with these matched API medians.

## New full-building research workloads

Medians of three fresh contexts. Action-to-render includes native automation action overhead; input-to-render starts at the actual timeline input event. Numerical transitions intentionally last120ms and are included. Panel update is the current-frame chart/DOM mutation, not proof that the WebGL scene has completed.

New entry: first scene334.1ms, first completed research frame554.9ms, ready observed616.9ms from navigation.

| Workload | Action → completed render (ms) | Actual input → completed render (ms) | Panel update (ms) |
|---|---:|---:|---:|
|First annual data frame|81.5|Not instrumented|78.7|
|Annual slider to2046|176.9|174.9|25.3|
|Climate-model variation|162.6|158.9|11.5|
|Scenario variation|146.9|144.3|8.2|
|Wetting coefficient variation|160.7|153.7|13.3|
|Temporal sampling step|162.9|148.9|18.8|
|Wetness threshold variation|162.0|156.2|10.6|
|Monitoring decision stage|9.7|7.9|8.4|

At2×, all21 unique annual years completed in10.486s median (10.461–10.521s). Per-frame load-to-render median for the ordered annual cycles is168.3ms including visual transitions. A restart observation may also include its previously displayed seed frame; this is not another scientific year.

The complete39-event uncertainty tour completed in24.701s at2×. Continuous looping observed42 completed events including the actual39→0 wrap. All supported sources were exercised; fixed scales and actual source identities were checked in the correctness suite. Full-building annual/tour/decision playback has no V10.1 equivalent, so no before-speedup is claimed.

## Transfer and cache scope

All53 compressed response files total3,091,004 bytes; exact raw fallbacks total28,967,208 bytes. The uninstrumented fresh local HTTP navigation plus first annual view transferred29,623,694 bytes across the document and41 resources. This includes preserved original architecture, spatial and climate assets; local HTML is not assumed to have production transport compression. This snapshot is taken at first annual readiness; in-flight preloads may continue. It is not a WAN benchmark.

The same fresh view loaded four compressed research response bodies totaling254,865 bytes, decoding to2,180,644 bytes. The ordinary workload processed36 response-body downloads (2,082,593 compressed bytes); the tour/loop cumulative workload processed112 bodies (6,372,479 bytes). These loader counters may include HTTP-cached refetches and are not asserted to be unique network transfer. Upcoming two frames preload, raw and player caches are bounded at eight, and observed preload failures were0. No scientific engine runs per research frame.

## Observed memory and scene stability

Main V8 after the matched archived workload: before19,925,240 bytes; after16,819,608 bytes. The separate new ordinary workload samples were15,708,788, 15,779,176, 29,603,812 bytes. After the tour:25,760,608 bytes; after looping:18,388,596 bytes. Garbage collection was not forced. These counters exclude worker/GPU heaps and unreported external ArrayBuffers; they are not total process memory.

Renderer geometries stayed7 and top-level scene objects stayed9 through tour and loop; all29,468 face values remained present. Raw cache entries stayed≤8, with no pending requests at the final observation. This finite test supports the absence of per-frame geometry accumulation; it does not prove indefinite leak freedom or performance on every device.

## Reproduction and evidence

Start the repository-subpath static server, install optional validation dependencies outside the hosting runtime, then run `node tools/v102/benchmark.cjs`. `tools/v102/validate.cjs after` orchestrates the retained, matched and new benchmark stages; no test dependency is required by GitHub Pages.

- [Matched original API samples](../../validation/v10.2/after/matched-performance.json) and [actual before samples](../../validation/v10.2/before/matched-performance.json).
- [Native pointer/reference/Advanced samples](../../validation/v10.2/after/interaction-performance.json).
- [New completed-frame, loop, memory and transfer samples](../../validation/v10.2/after/v102-performance.json).
- [Complete validation and recovery history](VALIDATION.txt), [actual screenshots and recordings](MEDIA.md).
