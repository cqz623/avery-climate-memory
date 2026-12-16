# V10.0 scientific audit

**Research question:** Where should we monitor historic masonry under uncertain future climate conditions?

Audit date: 15 December 2026, America/New_York. Reviewed baseline: merged PR #15, `88fa3ff9e876c3fa76339b12844d4dc0fbfc733a`. This is the Phase A inspection and computation plan. Newly produced V10.0 numerical findings and their executed checks belong in the experiment summary, findings and validation report; an archived assertion alone is not treated as a newly reproduced result.

## 1. Existing scientific foundation

| Component | Inspected implementation and evidence | Reuse and status |
|---|---|---|
| Original spatial analysis | `avery_spatial_data.json`; `index.html#geomData`; original display registration and `displayPoint()` | Fixed 29,468 original analysis faces, supplied positive areas, centers, orientation IDs, WDR and solar fields. Array position remains original face ID. Software/source preservation can be checked; the geometry is not an independent survey. |
| V7.2 dynamic priority | Original inline worker: `monitoringNormalize`, `monitoringClassify`, `monitoringCompose`, compact source caches; `tests/dynamic-monitoring.test.cjs` | Reusable computations with explicit E/C/P/S components and original-area midranks. Weighted priorities remain exploratory decision-support objectives, not a calibrated probability or the V10.0 categorical monitoring result. |
| V7.3 site selection | `site-selection.js` and UI; original A/B/C/D methods, constraints, exports, empty observation template; `tests/site-selection.test.cjs` | Reusable geometry, original-center distance, spacing/filter concepts, manual editing and export conventions. The existing strategies must remain available in Advanced Simulation. New categorical region selection needs an explicit adapter/heuristic and cannot falsify an old V7.2 source context. |
| V8.1 actual-date forcing | `observed-weather.js`, worker and UI; archived NASA POWER 2023–2024 demonstration and optional 2014–2023 reference/profile | Reusable validated software path with explicit provenance, frozen normalization and initialization. Gridded weather forcing is not a local masonry or on-site weather measurement. |
| V9.1 traceability | Thirteen methodology chapters; formula/parameter/data/reference/implementation registries; seven unresolved-source issues | Preserve all registries and source anchors. The mathematical recurrence is implemented and regression-tested, while missing original GH/Python derivation and physical calibration remain unresolved. |
| V9.2 experiments | Sealed E1–E6 configurations, exact worker adapter, lossless vectors, histories, tables and 44 scientific figures | Important numerical results can be reproduced with the same engine. Archived results can supply supporting evidence and avoid repeating completed compatible computations, with source checksums retained. |
| V9.3 and PR #15 interface | `tools/publication/build.cjs`, `publication*.js/css`, current `index.html`, `methodology.html`, `findings.html` | The current main page remains a parameter-driven simulator with fixed imported priority as its initial map. PR #15 brings controls forward; it does not create evidence-based monitoring classifications. V10.0 needs a distinct reference explorer while preserving these controls in a secondary workspace. |

The exact original worker is executed through `tools/research/engine.cjs`. That adapter exports references to the existing `simulate`, ensemble, sensitivity and monitoring functions. It does not contain a replacement recurrence.

## 2. Inputs, normalization and implemented factors

Six packed Float64 daily climate records cover 2021–2051: ACCESS-CM2, MRI-ESM2-0 and MIROC6, each under SSP2-4.5 and SSP5-8.5. The five source variables are precipitation, scalar wind speed, horizontal solar radiation, air temperature and relative humidity. Every record retains its own fixed 2021–2031 reference means, 4,017 daily records, for rain × wind, solar and vapor-pressure deficit. These references must not be recalculated from a chosen baseline, future window, face or parameter setting.

The actual modeled forcing is:

- Fixed imported face WDR proxy, normalized by its building maximum, multiplied by daily precipitation × scalar wind speed and fixed reference scaling.
- Fixed imported annual or seasonal solar-transfer fields applied to daily horizontal solar forcing. Seasonal coefficients use the fixed annual maximum, rather than a new maximum for every season.
- A temperature/RH-derived VPD drying proxy and the original background drying term.
- Existing wetting rate α, drying rate β and wetness classification threshold; these are computational assumptions, not material-specific measured properties.

The original bounded daily wetting-then-drying recurrence and operation order remain authoritative. Air temperature and humidity already enter VPD; additional masonry temperature, pore humidity, thermal transport, capillary transport, material layer or sensor parameters must not be invented for V10.0.

Each target year starts at index zero before one complete preceding calendar year of warm-up. Target-year metrics exclude warm-up and use the Gregorian calendar, including February 29. Ten-year summaries of these runs are summaries of independently initialized annual simulations, not an uninterrupted ten-year moisture trajectory.

## 3. Available reusable numerical outputs

### E1: time and spatial response

`research/results/legacy/summary.json` has 12 model/scenario/solar cases: three models × two SSP scenarios × two transfers. Each case contains 2026 and 2046 matched-year metrics and 2026–2035 versus 2037–2046 period metrics. Its lossless gzip bundles contain full-face reference/comparison/difference vectors for mean index, annual peak, persistence, longest wet period and wetting events. The annual building series has 252 rows, covering 21 years in each of the 12 cases. Face-level annual arrays for every year are not all archived.

**Important aggregation distinction:** archived E1 period persistence is the equal-year arithmetic mean of ten annual percentages. The requested V10.0 definition, total qualifying days divided by all valid simulated days, is a pooled-day proportion. Leap years make these definitions slightly different within a window. Both chosen windows contain 3,652 days. V10.0 must either retain and explicitly name the equal-year statistic or compute and name pooled-day persistence; it must not silently relabel one as the other.

The proposed primary experiment uses pooled-day persistence obtained from authoritative annual wet-day counts, with the E1 equal-year statistic retained as a separate reproduction check/supporting quantity. Annual mean, peak, event and longest-period conventions also need explicit labels; a mean annual maximum is not a maximum across an entire decade.

### E2: climate-model disagreement

Four E2 bundles retain three-model period-change mean, median, minimum, maximum, population SD and exact direction counts, with SSP scenarios and solar methods kept separate. They can reproduce existing agreement figures and provide comparison checks. V10.0 pooled-day statistics, if adopted, require fresh agreement calculations from the corresponding pooled outputs.

The six climate experiments are a structured three-model × two-scenario design. A frequency across those six conditions is a descriptive count of tested conditions, not six independent model samples or a probability. Model agreement must be calculated within a fixed scenario. Scenario differences must remain separately visible.

### E3: solar representation and local histories

Six E3 bundles contain Seasonal-minus-Annual differences under identical climate forcing and response assumptions. They can support mechanistic representation comparisons without claiming that either transfer is physically more accurate. `histories.json` has 24 original cached daily-history records for the two matched years and two methods across all six climate experiments. Histories include preregistered geometry-selected faces and the seven original monitoring sites. They are Float32 display-cache values, while authoritative annual aggregates and recurrence states use Float64.

These stored histories do not cover every arbitrary clicked face. An original-engine on-demand selected-face history is appropriate for an Explorer click; it must not rerun the complete ensemble. Its year, scenario, model, transfer and warm-up must be identified as a local example, distinct from multi-year statistics.

### E4: parameter and threshold sensitivity

The completed E4 design has 24 model/scenario/method/representative-year configurations. It uses the original α values 0.10/0.15/0.20 × β values 0.15/0.20/0.25 at threshold 0.40, plus threshold 0.30/0.50 at baseline α/β. Archived face vectors retain baseline and signed α/β/threshold responses, nine-cell range and corner interaction for mean and persistence.

**Missing archive detail:** the full nine-cell per-face annual matrices are returned by the original worker but were not retained in those bundles. Existing range alone cannot recover each face's minimum and maximum, nor the rankings and high-class membership of every corner configuration. Actual selected sensitivity reruns are required for full factorial classification stability. No inference from a single range value can replace those runs.

Parameter-factorial range, single-axis α/β effects and threshold effects must remain distinct. Threshold changes classify the same modeled daily state and do not change mean/peak moisture recurrence. Parameter ranges are selected computational assumptions, not statistical confidence intervals or measured material bounds.

### E5 and E6

E5 supplies actual historical-forcing event trajectories with dates selected from weather before moisture interpretation. It supports labeled local examples; its maximum-rain day is not a measured masonry wetting event, and subsequent weather is not controlled dry-down.

E6 has 128 original A/B/C/D strategy results across eight source configurations and four budgets, controlled one-factor stability tables, exact selected-site factorial responses, and a preregistered six-site illustration. They remain valid archived computations of those exact algorithms/configurations. They are not already a V10.0 persistence/uncertainty region classification or a universally optimal monitoring plan.

## 4. Duration and event definitions

The existing annual engine counts wet days when the unrounded recurrence state satisfies `M >= threshold`; equality qualifies. Longest wet period counts consecutive qualifying analysis days and is truncated at the year boundary. A wetting event is a dry-to-wet transition after the first analysis day; an initially wet January 1 is not a new event. Missing climate days must be rejected, rather than filled with synthetic values.

The requested mean above-threshold event duration is a new statistic. It must not be calculated as wet days divided by the existing wetting-event count: that count excludes an initially wet segment. For a complete finite analysis year, the number of analysis-clipped wet segments is `events + (first analysis day is wet ? 1 : 0)`. Mean clipped wet-segment duration is wet days divided by that segment count, or unavailable when no segment exists. This describes duration within the analysis window and cannot recover the true start/end of a physical wetting episode.

Authoritative wet-day counts can be recovered from the existing annual percentage and known year length using integer rounding, checked against actual histories. First-day membership must come from actual time-resolved output. Float32 cached values within a declared small boundary tolerance of the threshold require an ambiguity flag; they must not silently change the original Float64 event convention. An alternative is to report this duration only for actual on-demand histories and explicitly mark unavailable combinations. Neither approach warrants a new wetting/drying equation.

## 5. Required new V10.0 calculations

The proposed reduced design is declared before outcome-based selection:

1. **Primary period evidence:** Seasonal V2.1, all six model/scenario experiments, baseline α0.15/β0.20/threshold0.40, reference2026–2035 and future2037–2046. Recompute 120 authoritative annual outputs when pooled-day persistence and facewise interannual variability are needed. Compare their equal-year summaries with archived E1 vectors. Annual V1 remains a clearly labeled supporting formulation comparison from the existing exact outputs.
2. **Parameter robustness:** Seasonal V2.1, all six experiments, representative years2026/2046 only. Twelve existing sensitivity requests contain 132 annual configurations before compatible cache reuse. Record the nine factorial matrices and the two threshold variants needed for per-face extrema, ranking changes and class stability. Do not imply that parameters were varied across all twenty target years.
3. **Classification:** original-area ranks and top10/20/30% area sensitivity, high-class frequency across explicitly named cases, baseline/future transitions and area-weighted overlap/Jaccard/rank correlation. A new high-persistence class is an analytical convention, not a new physical damage threshold.
4. **Uncertainty evidence:** model disagreement, scenario dependence, representative-year parameter range, temporal variation, wetness-threshold sensitivity and ranking-boundary sensitivity as separate, named fields. No opaque weighted uncertainty score is required.
5. **Decision evidence:** transparent categorical monitoring purposes, spatially connected regions, representative candidate locations, geometric separation/orientation/height constraints, explicit shortfalls and manual/export support. Intermediate/unclassified faces remain possible.

The detailed adopted thresholds and selection rules must be fixed in `experiment-configurations.json`/`CLASSIFICATION_METHODOLOGY.md` before interpreting candidate outcomes. They are methodological conventions; sensitivity results should disclose dependence on those conventions rather than conceal it.

## 6. Ranking, agreement and region safeguards

The existing `monitoringClassify` offers a reusable tie rule: positive exact-score ties receive a descending original-total-area midrank; equality at a cutoff belongs to the upper class; exact zero is separate. Actual classified area can differ from nominal10/20/30% because whole ties remain together. `monitoringNormalize` instead uses positive-area percentile ranks, so it must not be silently substituted for a total-area rank. A new area-weighted rank correlation must state its denominator and zero/tie treatment.

A numerical sign tolerance such as1e-9 percentage points can distinguish arithmetic noise from exact/nonnegligible computed changes. It is a numerical convention, not a physically meaningful deterioration threshold. Historical exact-sign E2 results remain unchanged and must retain their original label. If a larger practical threshold is investigated, its results must be a separate declared sensitivity.

Region construction needs coordinate-aware adjacency. The export has106,318 vertices but only23,561 exact distinct coordinate triplets, so triangle-index adjacency alone would split many physically neighboring faces. Weld equal source coordinates for edge matching, then connect original faces sharing an edge and compatible monitoring/orientation labels. This is graph construction, not geometry modification. A metric tolerance, if used, must be declared in feet, tested, and kept separate from source coordinates. Corner contact is not edge contact.

Supplied face centers are close to unique-vertex means, not generally triangle-area centroids. Region representative coordinates must remain actual source face centers. An area-weighted average of those centers is only a descriptive region center. Spatial spacing reuses original three-dimensional Euclidean distances and the existing default3%-of-building-diagonal separation; it is not façade geodesic distance, a sensor footprint or proof of physical accessibility.

Zero WDR implies no wetting in this model. Such structural zeros must not automatically become physically verified dry reference locations. Positive-exposure low-persistence comparison sites and zero-WDR model diagnostics should be distinguished.

## 7. Missing evidence and scientific limits

The seven V9.1 provenance gaps remain open: original GH/Python records, directional WDR construction, EPW/solar solver and coefficients, recurrence/constants derivation, material calibration, exact climate-export processing, and original fixed-priority derivation. No available source justifies closing those gaps in this audit.

No field-verified accessibility map, masonry material composition, deterioration survey, sensor installation feasibility, on-site microclimate or measured masonry moisture dataset is available. Those attributes require future field verification, not automatic filling from simulated geometry. NASA POWER forcing remains gridded reanalysis/satellite/model data. Climate-model agreement and parameter response ranges do not establish physical prediction accuracy.

V10.0 can produce a reproducible computational monitoring proposal, retain uncertainty and generate an empty future-observation template. Proposed surface moisture, local temperature/RH, rainfall exposure and post-rain drying measurements are future research variables. They are not observations already collected or new implemented masonry physics.

## 8. Evidence required before publication

The baseline validation must be executed before changing production behavior, followed by the full applicable existing suite and new scientific/spatial/interface/performance tests after implementation. Important engine-based reproductions include the supplied Grasshopper configuration, a complete canonical period, and a canonical sensitivity request against exact stored full-face results. Merely reading an old successful report is insufficient.

New tests must cover annual boundary segments, leap days, missing input rejection, correct area weights/ties, sign tolerance, exact face alignment, region connectivity and candidate spacing, classification stability, deterministic exports and reference/custom separation. Map screenshots need actual-pixel checks on the existing registered viewer. Performance measurements must report actual load/selection/map-switch/evidence/custom-run timings and memory in their measured browser environment.

V10.0 numerical findings, candidate counts and final quantitative statements are deliberately deferred to executed result artifacts and the final validation report. This audit authorizes neither automatic merge nor deployment.

## 9. Executed numerical gate

The reduced experiment was subsequently executed twice with the original engine. Each independent process invoked 240 unique annual configurations and reused twelve already computed baseline endpoint configurations. Neither process used checkpoint replay. The complete 17,468,632-byte lossless raw artifact was byte-identical across the two runs: SHA-256 `52cf423788d67bc96bbeb72122c37b71773e91ecd14a61118270f6aa86e4a35b`.

The 348 source-parity checks compared 9,966,948 values with archived E1/E4 results and original selected-face cached histories. Maximum absolute difference was exactly zero. The nine supplied Grasshopper reference quantities matched at their established six-decimal precision; maximum residual against those rounded targets was `4.2967396041149186e-7`. The 19 new experiment tests passed with no skipped checks after actual result generation. See `engine-reproduction.json`, `reproducibility.json`, `engine-execution.log` and `experiment-tests.log`.

For ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1, newly pooled persistence is 22.079894172294946% in 2026–2035 and 20.992723733280734% in 2037–2046. The independently reproduced old equal-year values remain 22.080450146688264% and 20.99291698885063%. This small difference follows the declared leap-year day weighting; no moisture equation changed. Pooled mean index is 0.2520128046379413 and 0.24008289356982504, while the archived equal-year mean-index values remain intact.

No primary face/period had an ambiguous first-day threshold classification under the declared Float32 guard. Mean segment duration still remains unavailable when no above-threshold segment exists; that condition must not be displayed as a measured zero-day event. Final monitoring-region counts and candidate purposes are produced by the separately declared classification/selection stage and are not inferred from this engine audit.
