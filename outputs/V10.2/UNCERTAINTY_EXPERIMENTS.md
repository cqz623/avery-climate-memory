# V10.2 uncertainty experiments

Every response is a full29,468-face persistence vector. Absolute persistence is the percentage of valid simulated days qualifying under the selected modeled threshold. It is not calibrated material moisture content or deterioration probability. Source definitions and checksums are in [animation-frame-manifest.json](animation-frame-manifest.json), [experimental-configurations.json](experimental-configurations.json) and [DATA_PROVENANCE.md](DATA_PROVENANCE.md).

| Source | Varied configuration | Held conditions | Default tour |
|---|---|---|---:|
| Climate Model |ACCESS-CM2 → MRI-ESM2-0 → MIROC6 |Selected SSP and pooled period; Seasonal V2.1; α0.15 β0.20 θ0.40 |3 responses +1 actual spread summary |
| Scenario |SSP2-4.5 → SSP5-8.5 |Selected model and pooled period; same solar/parameters |2 responses +1 signed difference summary |
| Parameters |α0.10/0.15/0.20 with β0.20; then β0.15/0.20/0.25 with α0.15 |ACCESS-CM2 / SSP5-8.5; Seasonal V2.1; θ0.40; representative 2026 or 2046 |3 wetting +1 explicit reference restore +3 drying +1 nine-cell range |
| Time |2026 → … →2046 |Primary ACCESS-CM2 / SSP5-8.5; Seasonal V2.1; α0.15 β0.20 θ0.40 |21 actual annual sampling comparisons |
| Threshold |θ0.30 →0.40 →0.50 |Primary climate/solar/αβ and representative 2026 or 2046; underlying response history unchanged |3 responses |

All directions share the same player. Full tour requires one Play action; manual source/slider/matrix exploration leaves the tour cleanly. Configuration identities are discrete and never interpolated. A clearly identified short color transition is only a visual display between calculated endpoints.

## Climate models

Both SSPs and both pooled periods are supported, reusing12 retained response arrays. Response shows one model. Spread is `max(P)−min(P)` across the three compatible models in percentage points. Direction agreement compares each model's future-minus-reference pooled change using the original 1e−9 pp arithmetic tolerance. Membership disagreement compares original upper20 classifications. These three meanings have separate maps and legends.

Actual original-area direction-disagreement fractions are 84.23766606231138% for SSP2-4.5 and 56.67404251014614% for SSP5-8.5. They are not probabilities of a wrong prediction. Each experiment retains its own2021–2031 normalization, limiting physical cross-model interpretation.

## Scenarios

Every one of the three models supports both pooled periods. Signed difference is always SSP5-8.5 minus SSP2-4.5; membership change has a separate categorical display. A finite pair includes weather variability and own-normalization differences and cannot isolate a causal emissions effect. No assumption makes SSP5-8.5 universally wetter or more damaging.

## Parameters

All nine α×β cells exist at both representative years. Eight nonbaseline cells per year were executed previously but their full-face arrays were not retained; V10.2 reproduces only these 16 configurations through the unchanged worker. Baseline endpoints are reused from V10.1. No twenty-one-year factorial or new coefficient value is introduced.

The primary 2046 original-area mean of face-level nine-cell ranges is22.523844690041226 pp. Controlled one-factor weighted differences from α0.15/β0.20 are−7.391098192327274 pp at α0.10, +5.36441816080614 pp at α0.20, +5.905312353078363 pp at β0.15, and−4.4432510572988395 pp at β0.25. These are model sensitivity results, not confidence intervals or calibrated masonry properties.

## Time

Annual persistence/ranks are actual V10.1 results.2026–2035 compare with the reference pool;2037–2046 with the future pool.2036 is an actual 366-day year outside both pools: its response is displayed with an explicit unavailable comparator, never a fabricated difference or overlap.

For the 20 compatible years, signed deviations and original-area upper20 Jaccard/entered/left membership are exact. Annual-versus-matching-pool Jaccard ranges96.46673842392053% (2044) to 99.12714217791537% (2032). This differs from the archived within-case reference/future pooled overlap98.36813341588324–99.63182448829468%. A selected annual sample does not establish a long-term climate trend or recalculate the monitoring plan.

## Threshold

The actual primary 2046 weighted persistence values are 33.60974772125808%,22.575614443280845% and 13.609689124581156% at θ0.30/0.40/0.50. Supported2026 results are also available. The selected-face counter uses actual integer qualifying days and valid-day metadata; no pooled count is inferred. Changing the threshold classifies the same response history rather than changing a material saturation state.

## Conditional features omitted

Other models/scenarios retain annual building summaries but not the full-face intervening-year arrays. The five additional cases cover 105 annual slots: ten retained endpoint arrays and 95 missing intermediate-year configurations. Optional annual model-spread and scenario-difference players are not included, and no optional replays were performed. Complete three-model/two-scenario pooled experiments remain operational. Full-building daily playback is not duplicated in Explore; the original Advanced daily player and selected-face daily history remain. No unavailable frame is counted as validated.
