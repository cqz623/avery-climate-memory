# Robustness of Monitoring Priorities under Climate and Model Uncertainty

This document declares the V10.0 experiment before its new executions. It builds on known V9.2 results and is not an independent blinded confirmatory study. Numerical outcomes are recorded separately in `engine-reproduction.json`, `reference-inputs.json.gz`, the final experiment summary and research findings. The configuration file and the separately declared classification rules are sealed by checksums in every executed result.

## Research objective

Identify façade locations that retain a relatively high modeled moisture-persistence classification across the supported climate experiments, and distinguish locations whose classification changes with model, scenario, temporal sample, response parameters or wetness threshold. A monitoring purpose is a conditional research proposal, not measured deterioration or physical validation.

Increasing, decreasing, numerically unchanged and mixed climate responses are all admissible. Future climate is not assumed to increase persistence. Agreement describes only this finite structured design.

## Controlled source and reduced design

The original 29,468 faces, source coordinates, areas, WDR/solar fields, registration, CMIP6 records, normalization and recurrence are fixed. Every moisture state is produced by the original worker through `tools/research/engine.cjs`; V10.0 code only selects runs and aggregates their outputs.

| Treatment | Primary evidence | Supporting sensitivity |
|---|---|---|
| Climate experiments | ACCESS-CM2, MRI-ESM2-0, MIROC6, each under SSP2-4.5 and SSP5-8.5 | Same six experiments; models remain grouped within each SSP for agreement |
| Solar transfer | Seasonal V2.1 | Original Annual V1 versus Seasonal V2.1 archived comparisons, explicitly labeled with their original aggregation |
| Reference period | 2026–2035, ten years, 3,652 valid days | Representative year 2026 is a separate single-year comparison |
| Future period | 2037–2046, ten years, 3,652 valid days | Representative year 2046 is a separate single-year comparison |
| Baseline response | α0.15, β0.20, threshold0.40 | Original α0.10/0.15/0.20 × β0.15/0.20/0.25 factorial at0.40; threshold0.30/0.50 at baseline α/β |
| Normalization | Each experiment's own fixed 2021–2031 reference, 4,017 days | Identical denominators across its years, transfers and response parameters |
| Initialization | Zero initial index before one complete preceding calendar year | Each target year remains independently initialized; warm-up excluded |
| Relative high-area rule | Original-total-area upper20% midrank convention | Upper10% and upper30% classification sensitivity; full exact ties remain together |

The bridge year 2036 is excluded to retain the existing equal-length, nonoverlapping windows. Both windows contain Gregorian leap days. They are finite temporal samples, not proof of a long-term climate trend.

The primary calculation has 120 annual configurations: six experiments × twenty target years. Parameter/threshold sensitivity has twelve representative-year cases and eleven configurations per case. Twelve central baseline configurations reuse the already computed authoritative endpoint arrays. The reduced execution therefore invokes the original annual function for **240 unique configurations**, rather than repeating the twelve baselines or evaluating an unnecessary all-year parameter factorial.

Parameters and wetness thresholds are varied only in 2026 and 2046. No statement may imply that all nine parameter cells or all three thresholds were evaluated throughout both decades. The complete existing Annual V1/V2.1 experiments remain available as supporting results; a newly pooled Seasonal statistic must not be relabeled as an archived equal-year Annual result.

## Persistence and temporal quantities

For face `i`, annual qualifying days are obtained from the original Float64 classification `M(i,t) >= threshold`. V10.0 pooled persistence is:

`P(i) = sum qualifying analysis days / sum valid analysis days`.

Raw result fields named `persistencePercent` contain `100 × P`. CSV exports must distinguish this percentage from a fraction. A future-minus-reference change in percentages is a **percentage-point** difference.

The worker already returns an unrounded annual percentage and exact year length. Recovering `round(annualPersistence × days /100)` must reproduce an integer wet-day count within1e-9 percentage points. The runner rejects inconsistent input rather than rounding an arbitrary published decimal value into a scientific count.

The old E1 period statistic is the equal-year arithmetic mean of ten annual percentages. It is retained as a separate all-face numerical parity check; leap-year weighting means it is not generally identical to the new pooled-day proportion. Pooled mean index weights original unrounded Float64 annual means by actual year length. Temporal variability is the population SD of ten annual persistence percentages with equal annual weights and remains a separate descriptor.

Both the mean and maximum annual longest above-threshold run are exported. They are different quantities. Annual peaks remain a mean of face-level annual maxima. Annual boundaries are never joined into a continuous decade-long wet period.

## Wetting events and segment duration

The original wetting-event count records dry-to-wet transitions after the first target-year day. An initially wet first day is not a new event. Longest wet runs and individual segment durations are truncated at the analysis-year boundary. Warm-up states affect the response but contribute no target-year statistics.

Mean above-threshold duration is derived from actual modeled output using the following boundary-aware definition:

`clipped wet segments = original wetting events + (first analysis day wet ? 1 : 0)`

`mean clipped segment duration = qualifying analysis days / clipped wet segments`.

There is no mean duration when no segment exists. Period duration pools qualifying days and segment counts across independently initialized years, rather than averaging annual ratios. It cannot reconstruct the true beginning or end of a physical moisture episode outside the analysis boundary.

The original daily display cache is Float32. Its first-day value is used only when farther than1e-7 from the threshold. If that boundary is ambiguous, segment count/duration for the affected period is unavailable and explicitly flagged. Original Float64 persistence, event count, longest run and mean remain available; they are never replaced by rounded-cache classifications. Actual cached curves are suitable for local examples when their declared precision is retained.

## Ranking and uncertainty

The ranking denominator is the entire original analyzed area. Positive exact ties receive a descending area midrank; equality at the high-class boundary belongs to the upper class, and raw zero remains separate. An exact tied group can make the actual classified area differ from its nominal cutoff. Face counts never replace area weights.

V10.0 computes parameter min/max/range, controlled α/β effects, wetness-threshold variants, baseline/min/max relative rank and membership bitmasks. Nine parameter bits use α as the outer loop and β as the inner loop; baseline is slot4. Three threshold bits are0.30/0.40/0.50. Masks record actual tested classifications without retaining an unnecessary second archive of every full annual matrix.

Model change-direction agreement is evaluated within an SSP using1e-9 percentage points as an arithmetic-noise tolerance. It is not a physically meaningful damage threshold. SSP differences, model spread, parameter range, temporal variability, threshold sensitivity and ranking-boundary sensitivity remain identifiable components. No weighted uncertainty score or prediction-correctness probability is introduced.

Monitoring-purpose stability means **relative classification stability across the tested conditions**. It is not absolute prediction accuracy or a guarantee of a narrow moisture-index range. Sign disagreement remains separate because a consistently high relative-exposure face can have uncertain future-minus-reference direction.

## Prospectively fixed monitoring rules

The canonical definitions are in `classification-rules.json` and `CLASSIFICATION_METHODOLOGY.md`. The engine protocol records their checksum before execution. They include high support in at least five of six experiments in both periods; low support in at most one in each period; intermediate/structural categories; five transparent membership-change families; and a conditional six-site proposal with explicit shortfalls.

Source-coordinate shared-edge adjacency defines regions without changing geometry. Proposed sites retain actual face IDs and supplied centers. The existing3%-of-diagonal source-center spacing concept limits redundant adjacent selections, with orientation and height-band diversity considered explicitly. No physical access, material composition, installation feasibility or existing deterioration is inferred. All candidates require field verification.

## Verification and reproduction

Before V10.0 changes the reference interface, execute the existing baseline suite. Important new numerical checks independently reproduce all five archived equal-year period metrics for every primary Seasonal climate case, all matched-year arrays, actual selected-face cached histories and all archived mean/persistence sensitivity response vectors for the twelve representative cases. The supplied Grasshopper daily and imported-priority references are checked at their established six-decimal precision.

Declare the protocol before computation:

```sh
node tools/v10/experiment.cjs --declare
```

After reviewing the protocol and completing the baseline checks, execute:

```sh
node tools/v10/experiment.cjs --run
node --test tests/v10-experiment.test.cjs
```

The declaration command refuses to silently overwrite an existing protocol. The runner writes new V10.0 artifacts only. Optional task-local checkpoints outside the served repository permit an explicitly requested `--resume` with the identical protocol and source signature; reuse must be reported. No archived V9.2 result, climate source, geometry asset, formula or fixed imported priority is regenerated or changed.

The scientific output is lossless gzip JSON. Array position remains original face ID. The website consumes compact derived lookups and requests detailed local histories on demand; a building click must not execute the complete ensemble. A Node/Python/browser environment is needed only for reproduction and testing, not for static GitHub Pages use.

## Limits

The moisture-response index is dimensionless, simplified and physically uncalibrated. Independent fixed normalizations, incomplete upstream provenance, gridded forcing, finite models/windows, selected response ranges and annual initialization limit interpretation. The original seven source gaps remain open. No field measurement, sensor integration, inversion, material calibration or independent physical validation is introduced. Monitoring purposes and suggested observations concern future research and require independent site/material/access/heritage review.

## Executed outcome record

Both fresh executions completed the declared 240 unique annual configurations, with twelve baseline endpoint reuses in each process and no checkpoint resume. Their lossless raw artifacts are byte-identical. All 348 archived-array/history parity checks were exact across 9,966,948 compared values, and all nine Grasshopper reference values retained their established precision. The 19 new aggregation/executed-result tests passed without skips. Actual records and checksums are in `engine-reproduction.json` and `reproducibility.json`; these correctness execution times are not a claim about browser interaction performance.

The original-area building means of **pooled-day persistence** are:

| Climate experiment | Reference 2026–2035 (%) | Future 2037–2046 (%) | Future minus reference (pp) |
|---|---:|---:|---:|
| ACCESS-CM2 / SSP2-4.5 | 23.832917 | 19.566229 | −4.266689 |
| MRI-ESM2-0 / SSP2-4.5 | 21.326345 | 20.376922 | −0.949423 |
| MIROC6 / SSP2-4.5 | 19.480508 | 19.191179 | −0.289330 |
| ACCESS-CM2 / SSP5-8.5 | 22.079894 | 20.992724 | −1.087170 |
| MRI-ESM2-0 / SSP5-8.5 | 19.884458 | 20.230975 | +0.346516 |
| MIROC6 / SSP5-8.5 | 20.253973 | 19.094307 | −1.159666 |

These are separate structured experiment results, with independently fixed normalization. Their differences cannot be interpreted as absolute physical masonry moisture changes or as an isolated causal estimate of emissions forcing. In particular, the positive MRI-ESM2-0 / SSP5-8.5 response and the negative responses in the other tested cases demonstrate why no universal increase or decrease was imposed by the experimental design. Building means do not replace localized face/region evidence.
