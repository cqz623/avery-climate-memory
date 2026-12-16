# V10.1 data availability and precision

V10.1 extends the merged V10.0 reference at main commit `4c2d418be4e1c9999d91ebd18de61ef77be2c95d`. It does not replace the sealed 240-configuration experiment, its classification rules, its raw artifact or its six proposed monitoring locations. All arrays retain original zero-based face IDs 0–29,467.

## Existing evidence and supported interactions

| Evidence | Actual stored availability | V10.1 use and limits |
|---|---|---|
| Pooled persistence and relative ranks | All 29,468 faces, six model/scenario cases; 2026–2035 and 2037–2046, 3,652 days each | Exact reference/future endpoints; signed percentage-point differences; explicitly visual interpolation only between endpoints. No intermediate simulation year is inferred. |
| Top 10/20/30% classifications | V10.0 retains all three summary results and per-case rank/membership inputs; only top20 full map was originally serialized | Replay the exact frozen `tools/v10/analysis.cjs` procedure for all three boundaries. Full categories, support counts, six-case masks, five separate instability flags, original-area transitions and connected-region eligibility are serialized. No categorical interpolation or alternative candidate relocation. |
| Annual building-wide metrics | V9.2 archives all five annual building means for 2026–2046, including 2036, for all model/scenario/solar arms | Supporting check for the new selected-face annual arrays; these building means cannot substitute for individual-face results. |
| Annual individual-face metrics | Existing V10.0 and V9.2 full-face annual vectors cover the endpoint years 2026/2046. Full-face arrays for intervening years were not retained | V10.1 replays **21 primary reference configurations** through the unchanged original worker: ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1 / α0.15 β0.20 θ0.40. It stores exact mean/peak/persistence plus integer wet days, longest runs and original event counts. These are supporting replays, not a repeat of the 240-arm robustness design. |
| 2036 | Existing V9.2 building-level annual result; now also independently replayed for all original faces | Explicitly an available bridge year with 366 days. It is excluded from both pooled comparison windows. No gap is filled by interpolation. |
| Daily histories | Existing V9.2 archive stores actual Float32 histories for selected representative/site faces in 2026/2046. The original worker can calculate any valid selected face/year on demand | On-demand daily curves remain actual original-worker histories, with full preceding-year warm-up and initialization. Full-face 21-year daily histories are not downloaded or generated in advance. |
| Wetness threshold sensitivity | Frozen V10.0 primary 2026/2046 persistence vectors at θ0.30/0.40/0.50; other climate cases also remain archived | Instant selected-face threshold persistence uses those exact endpoint vectors. Full-precision annual event/longest statistics at alternative thresholds come from the original worker when requested. Representative-year results never overwrite pooled θ0.40 values. |
| Uncertainty components | V10.0 model direction/spread, canonical parameter range, future annual variability and threshold range | Reuse the old loaded arrays. New derived vectors are only signed ACCESS-CM2 future SSP5-8.5 minus SSP2-4.5 persistence and the primary 2026/reference-pool and 2046/future-pool signed contrasts. Units and scopes remain distinct. |

## Supporting annual reproduction

`tools/v101/build-data.cjs` makes 21 unique primary annual calls using `tools/research/engine.cjs`, which executes the exact unchanged inline worker. Each independently initialized year starts at zero, runs its complete preceding year as warm-up, and excludes warm-up days from the metrics. Normalization remains the experiment's fixed 2021–2031 statistics.

Every original endpoint metric vector reproduces V10.0 exactly. Reaggregating the 20 in-window years reproduces both old pooled persistence and day-weighted mean arrays exactly, along with annual peak/longest/event aggregations. All 105 original building/year means also reproduce exactly. The unit suite independently calls all 21 years again and compares every stored face metric directly with the original engine. No formula, coefficient, normalization or original tolerance is changed to make these checks pass.

`supporting-replay-validation.json` records the actual build checks. `interaction-manifest.json` identifies every source checksum, year, valid day count, configuration, file size and binary layout.

## Precision and temporal interpretation

Annual mean, peak and persistence are lossless Float64 values from the original worker. Wet-day, event and longest-run counts are exact Uint16 integers. There is no precision-reducing conversion of annual scientific summaries.

Daily display histories are the **existing Float32 worker cache**, not a newly invented double-precision time series. A brush over those actual samples can describe the selected display record, while authoritative full-year statistics come from the original annual calculation. Float32 values within the documented numerical guard around the threshold must not silently replace the original full-precision wet-day classification. Threshold ambiguity, clipped boundaries, unavailable values and display precision need explicit labels.

Original wetting events count dry-to-wet transitions and exclude an initially wet first analysis day. A brushed interval has its own clipped spell definition; it must not be relabeled as a whole-year event count or joined across independently initialized years. Leap days are retained in their actual year.

## Mechanistic data that actually exist

The original worker calculates daily rain × wind forcing, solar input and VPD from temperature and RH. Its wetting dose uses α and the normalized original WDR exposure; its drying exponent combines a baseline term, β-scaled VPD and the chosen solar transfer. These are implemented model inputs and assumed coefficients, not measured local masonry conditions or independent causal contributions.

The existing source registry interprets raw precipitation, wind and solar columns as mm/day, m/s and kWh/m²/day, with the original conversion provenance gaps retained. VPD is the implemented kPa proxy. Forcing series must retain separate units/axes from the dimensionless modeled moisture-response index. No new thermal, capillary, sorption, saturation, material-damage or field-observation model is introduced.

## Browser loading

The static `v101-data.js` lookup reuses the memoized V10 reference loader and its old map arrays. Its own initial binary payload contains only classification arrays and the three additional signed uncertainty arrays. Annual face records are fetched lazily in 512-face chunks with verified SHA256 and byte counts, in-flight deduplication and an eight-chunk LRU. No V10 raw ensemble gzip or complete 21-year daily history is automatically fetched.

The loader resolves every resource relative to its manifest, preserving the GitHub Pages repository subpath. Missing, corrupt, nonfinite, misaligned or provenance-inconsistent evidence produces an explicit failure rather than a fabricated value.
