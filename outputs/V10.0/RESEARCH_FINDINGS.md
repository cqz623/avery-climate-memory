# V10.0 research findings

**Robustness of Monitoring Priorities under Climate and Model Uncertainty**

Protocol `V10-MONITORING-ROBUSTNESS-1` evaluates persistence and the stability of relative monitoring classifications. It identifies computational candidate locations for future observation. It does not establish measured material moisture, deterioration probability, physical model validity or approved sensor installations. Every new candidate has `fieldVerified: false`.

The authoritative numerical sources are [experiment-summary.json](experiment-summary.json), [reference-inputs.json.gz](reference-inputs.json.gz) and [monitoring-plan.json](monitoring-plan.json). [RESEARCH_EXPERIMENT.md](RESEARCH_EXPERIMENT.md) records the reduced design; [CLASSIFICATION_METHODOLOGY.md](CLASSIFICATION_METHODOLOGY.md) records the prospectively declared decision rules. Figures and this report describe those executed results without tuning the policy after inspecting category counts.

## Scope and denominators

The primary experiment contains ACCESS-CM2, MRI-ESM2-0 and MIROC6 under each of SSP2-4.5 and SSP5-8.5. These are three models within two separate scenarios, not six independent probabilistic ensemble members. All use original Seasonal V2.1 transfer, wetting coefficient α = 0.15, drying coefficient β = 0.20 and wetness threshold θ = 0.40. Each climate experiment retains its own fixed 2021–2031 reference statistics.

Reference years 2026–2035 and future years 2037–2046 each contain **3,652 analysis days**, including leap days. Persistence is `100 × total wet days / total valid days`, where wet means the original full-precision index is at or above θ. Day-weighted mean index is pooled separately. Each annual calculation retains its own preceding-year warm-up; moisture states and wet spells are not joined across annual boundaries. The unused bridge year 2036 does not silently enter either window.

All area calculations use the unchanged areas of **29,468 original faces**, totaling **46,502.703094 ft²**. V9.2's equal-year averages are preserved as a separate reproducibility check. Their small leap-day weighting differences are not scientific-formula changes or evidence of failed reproduction.

## Persistence changes depend on the climate case

The table reports original-area-weighted means. P is the percentage of simulated days meeting the threshold; ΔP is future minus reference in **percentage points**. Mean index is dimensionless. Configuration IDs use `V10-P-{model}-{scenario}`.

| Model | Scenario | Reference P (%) | Future P (%) | ΔP (pp) | Reference mean index | Future mean index |
|---|---|---:|---:|---:|---:|---:|
| ACCESS-CM2 | SSP2-4.5 | 23.832917 | 19.566229 | −4.266689 | 0.258223 | 0.234056 |
| MRI-ESM2-0 | SSP2-4.5 | 21.326345 | 20.376922 | −0.949423 | 0.245421 | 0.237367 |
| MIROC6 | SSP2-4.5 | 19.480508 | 19.191179 | −0.289330 | 0.232290 | 0.232690 |
| ACCESS-CM2 | SSP5-8.5 | 22.079894 | 20.992724 | −1.087170 | 0.252013 | 0.240083 |
| MRI-ESM2-0 | SSP5-8.5 | 19.884458 | 20.230975 | +0.346516 | 0.237054 | 0.231313 |
| MIROC6 | SSP5-8.5 | 20.253973 | 19.094307 | −1.159666 | 0.238619 | 0.229014 |

Five cases decrease in pooled persistence and MRI-ESM2-0/SSP5-8.5 increases. Threshold duration and mean index can respond differently: that MRI case has increasing persistence but decreasing mean index, while MIROC6/SSP2-4.5 has the opposite combination. A higher scenario label does not imply greater modeled wetness or deterioration. Independent climate normalization and weather variability prevent interpreting cross-scenario differences as isolated emissions effects or calibrated physical moisture differences.

Three-model agreement on the **sign** of face-level period change also depends on SSP:

| Scenario | All three decrease (% area) | All three increase | All numerically unchanged | Mixed directions |
|---|---:|---:|---:|---:|
| SSP2-4.5 | 7.892442 | 0.000000 | 7.869892 | 84.237666 |
| SSP5-8.5 | 35.456066 | 0.000000 | 7.869892 | 56.674043 |

These classes partition the original area. The `10⁻⁹ pp` sign tolerance handles arithmetic noise only; it is not a physically validated negligible-change threshold. All-three-unchanged area here coincides with the structural zero-response area. Agreement is descriptive and does not measure probability of correctness. See [Figure 5](figures/05-climate-model-agreement.svg).

## Relative spatial patterns are more consistent than their absolute changes

Within individual climate experiments, the upper-20% reference/future footprints have area-weighted Jaccard similarity **0.983681–0.996318**. The declared weighted correlation of area ranks is **0.997678–0.999588**. Exact zero has its own rank-zero class, positive values receive original-area-weighted tied midranks, and ties are never split by face ID. These results support a consistent relative spatial ordering within the tested model, not validated absolute predictions.

Single-year versus pooled-period upper-class Jaccard ranges from **0.968422 to 0.989168** for 2026/reference, and **0.961908 to 0.987742** for 2046/future. Thus endpoint years retain much of the footprint but do not reproduce the full-period classification exactly.

The alternative upper-area decision boundary matters. Relative to the primary 20% rule, the both-period, six-case high-support set has Jaccard **0.480050** at the 10% boundary and **0.666808** at the 30% boundary. The complete purpose classification retains **84.665200%** and **86.889916%** of original area, respectively. These are sensitivity tests of a research decision boundary, not alternate material damage thresholds. Exact area transitions are retained in the machine-readable summary and [Figure 4 data](figures/statistical-data.json). See [Figure 4](figures/04-spatial-overlap-comparison.svg).

## Membership stability and change direction answer different questions

Primary high support requires upper-20% membership in at least five of six climate cases in **each** period; low support allows at most one case in each period. Intermediate evidence remains explicit. Stability then tests five source families without a weighted combined score:

| Membership-change flag | Faces | Original area (%) |
|---|---:|---:|
| Within-SSP climate model differences | 175 | 0.485914 |
| Paired scenario differences | 173 | 0.474660 |
| Nine-cell α–β experiments | 832 | 2.518450 |
| Single-year versus pooled-period sampling | 609 | 1.776890 |
| Wetness thresholds 0.30 / 0.40 / 0.50 | 727 | 2.184057 |

These flags overlap and must not be added as disjoint percentages. Parameter and threshold flags cover 2026 and 2046 only, not all twenty analysis years. Stable membership means a face stays within, or outside, the declared upper-area class across the tested conditions. It does not require identical absolute values or agreement on climate-change direction. Continuous model spread, scenario span, α–β range, temporal variability and threshold response remain separately available.

## Parameter response remains a substantive, explicitly bounded assumption

Twelve representative-year cases use the original engine at the nine combinations of α = 0.10/0.15/0.20 and β = 0.15/0.20/0.25, with θ fixed at 0.40. Two additional threshold runs at 0.30 and 0.50 retain baseline α and β. The twelve baseline endpoint results are reused from the primary runs. No period-wide full factorial, new material coefficient or Monte Carlo distribution is implied.

The original-area-weighted mean of **each face's** nine-cell persistence range spans **16.775193–27.792623 pp** across the twelve cases. For ACCESS-CM2/SSP5-8.5/2046 it is **22.523845 pp**. Under that same forcing, lowering α to 0.10 changes building mean persistence by **−7.391098 pp**, raising α to 0.20 by **+5.364418 pp**, lowering β to 0.15 by **+5.905312 pp**, and raising β to 0.25 by **−4.443251 pp**. At θ = 0.30/0.40/0.50, building mean persistence is **33.609748% / 22.575614% / 13.609689%**.

The mean face-level max–min range and a signed building-level climate-change effect are different statistical constructs. Comparing their bar lengths does not establish that parameter uncertainty dominates climate effects. Parameter ranges are not confidence intervals, and assumed α/β values are not calibrated masonry properties. [Figure 6](figures/06-parameter-sensitivity-comparison.svg) keeps one-factor responses, grid ranges and threshold responses in separate panels.

## Monitoring categories and connected regions

| Purpose / retained evidence | Faces | Area (ft²) | Original area (%) | Connected regions | Eligible regions |
|---|---:|---:|---:|---:|---:|
| Persistent Exposure Monitoring | 5,749 | 8,765.899845 | 18.850302 | 256 | 213 |
| Model Validation Monitoring | 317 | 465.062865 | 1.000077 | 126 | 52 |
| Exploratory Monitoring | 427 | 597.660614 | 1.285217 | 152 | 67 |
| Reference Monitoring | 18,478 | 32,888.934015 | 70.724779 | 321 | 294 |
| Intermediate evidence | 97 | 125.433292 | 0.269733 | 66 | 0 |
| No modeled wetting mechanism | 4,400 | 3,659.712464 | 7.869892 | 215 | 0 |
| Evidence unavailable | 0 | 0 | 0 | 0 | 0 |
| **Total** | **29,468** | **46,502.703094** | **100.000000** | **1,136** | **626** |

All faces belong to exactly one connected region. Exact coordinate welding reconstructs shared edges across duplicated exported vertex indices without moving the geometry. Regions preserve monitoring purpose and original orientation; point contacts do not connect them. Automatic candidate eligibility additionally requires a monitoring-purpose category, positive modeled exposure and at least two connected faces. Counts are computational region counts, not surveyed patches with verified access.

“Reference” and “relatively low” mean consistently outside the declared upper-area persistence class. They do not mean bottom quintile, physically dry masonry or low damage risk. Structural zero-WDR/no-modeled-wetting faces are kept separate and are not eligible dry reference locations.

## Six proposed monitoring locations

The declared budget and purpose quotas produce six locations, without filling a missing purpose from another category. Each is an original source face in a distinct eligible connected region. Orientation/height representation, region area and the source-coordinate spacing rule determine selection; the rules are not an optimized physical coverage model.

Scalar P values below use the primary ACCESS-CM2/SSP5-8.5 pooled periods. Broader support counts and membership flags retain their six-case/twelve-sensitivity-case scope.

| Candidate | Face ID | Region | Purpose | Reference P (%) | Future P (%) | ΔP (pp) | Support reference/future | Membership changes |
|---|---:|---|---|---:|---:|---:|---|---|
| V10-01 | 14474 | R1-13472 | Persistent exposure | 47.015334 | 44.331873 | −2.683461 | 6/6; 6/6 | None tested |
| V10-02 | 14907 | R1-14694 | Persistent exposure | 45.399781 | 42.853231 | −2.546550 | 6/6; 6/6 | None tested |
| V10-03 | 23094 | R2-23092 | Model validation | 42.278204 | 40.032859 | −2.245345 | 5/6; 6/6 | All five families |
| V10-04 | 14936 | R2-14726 | Model validation | 41.867470 | 39.512596 | −2.354874 | 6/6; 6/6 | Parameters, temporal sampling, threshold |
| V10-05 | 22904 | R3-22902 | Exploratory | 39.759036 | 37.349398 | −2.409639 | 0/6; 0/6 | Parameters |
| V10-06 | 20119 | R4-20098 | Reference | 9.748083 | 9.036145 | −0.711939 | 0/6; 0/6 | None tested |

The minimum permitted separation is **6.372227 source feet**, 3% of the original vertex-box diagonal. All selected pairs satisfy it. The plan covers original orientation groups 0/1/2/4 and all three source-height bands. The mean nearest-candidate distance over original area is **33.443518 ft**, with maximum **69.466118 ft**; these describe coordinate proximity, not physical sensor measurement coverage. There are no unfilled slots. Exact original coordinates, rationale, proposed observations and field-verification requirements are in [monitoring-plan.json](monitoring-plan.json).

## Local history illustrates temporal sampling limits

[Figure 7](figures/07-representative-local-temporal-response.svg) uses actual archived Float32 daily states for original monitoring-site face **27916**, ACCESS-CM2/SSP5-8.5, Seasonal V2.1, α/β/θ = 0.15/0.20/0.40. This existing example is separate from the six new candidate faces. Both displayed years are non-leap years with 365 actual daily values and independent preceding-year warm-ups.

The face has **17 wet days** in 2026 and **34** in 2046: annual persistence **4.657534% → 9.315068%**, longest wet period **3 → 6 days**, and original wetting events **8 → 10**. Yet its pooled-period persistence is **6.325301% → 5.832421%**. Endpoint-year behavior therefore cannot substitute for period statistics or establish a trend.

Mean clipped wet-spell duration is **2.431579 days** in the reference period and **2.629630 days** in the future period, pooling wet days over year-clipped segment counts. Maximum within-year longest spells are **8** and **9 days**; these are not ten-year continuous spells. In the full primary evidence, no face has an ambiguous Float32 first-day threshold indicator. Where there is no wet segment the mean duration remains undefined, not a synthetic zero. Source dates, Float32 values and independent count/longest/event checks are preserved in the [statistical manifest](figures/statistical-manifest.json).

## Reproduction and remaining scientific limits

The new evidence executed **240 unique original annual calls**, plus twelve baseline endpoint reuses. A second independent execution reproduced the raw gzip artifact byte for byte. Across **348 archive parity checks and 9,966,948 compared values**, maximum absolute difference was **zero**. All 19 new experiment tests passed after artifact generation. Source identity, exact areas, original face order, normalization and recurrence remain explicit in [engine-reproduction.json](engine-reproduction.json) and [reproducibility.json](reproducibility.json).

The canonical Grasshopper configuration retains area-weighted daily mean **0.276187687557**, face mean **0.258359880897**, minimum **0**, maximum **0.466405570507**, face 23308 **0.344047248363**, face 3359 **0.344928592443**, and faces 21876/28342 **0**. Imported monitoring-priority area-weighted mean remains **37.511797570326**. Maximum discrepancy from the user's six-decimal reference values is **4.296740 × 10⁻⁷**, within their displayed precision; scientific formulas were not adjusted to force agreement.

The model represents rain × wind wetting exposure and solar/VPD drying through a simplified recurrence. It does not resolve calibrated material heat/moisture transport, sorption, capillary flow or condensation. The seven existing provenance gaps remain open. Internal consistency and archive reproduction are software/scientific traceability checks, not field validation.

Future work should verify each exact location, masonry material and installation feasibility; define calibrated instrument methods and measurement units; record local temperature/RH, rainfall context, surface moisture and post-rain drying; and test the response with independent held-out observations. These are **proposed future measurements**. No field observation, material calibration, new climate record or validation claim is introduced in V10.0.

Figures 4–7 are exported as vector SVG and 300-dpi PNG. [statistical-manifest.json](figures/statistical-manifest.json) retains exact plotted data hashes, source-file hashes, configuration IDs, units, periods, captions, limits and output hashes. The generator reads frozen evidence and calls no simulation engine.
