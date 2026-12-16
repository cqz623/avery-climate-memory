# V10.0 classification and candidate-selection methodology

Protocol **V10-MONITORING-ROBUSTNESS-1** is declared before examining the new classification or plan outcomes. The machine-readable rules are in [classification-rules.json](classification-rules.json). These are transparent computational research choices, not calibrated material or damage thresholds. The original imported six-experiment monitoring-priority field remains unchanged and distinct from the new categorical map.

## Persistence and temporal boundaries

For each original face, V10.0 persistence is **100 × wet analysis days / valid analysis days**, using the original `M ≥ threshold` test. Each ten-year window contains 3,652 valid days: 2026–2035 and 2037–2046. Original 2021–2031 normalization remains independently fixed for each climate experiment. The primary transfer is Seasonal V2.1; Annual V1 research and all custom controls remain available separately.

Each original annual simulation starts at zero and uses its complete preceding calendar year as warm-up. The ten annual calculations are independent initialized experiments. Their states and wet spells are not silently joined across year boundaries. V9.2's equal-year average of annual percentages is preserved and reproduced separately; it is not relabeled as pooled-day persistence.

Original wetting-event counts exclude an initially wet first analysis day. A year-clipped wet-spell count therefore equals the original event count plus an indicator that the first analysis day is wet. Mean clipped wet-spell duration pools authoritative wet days over these spell counts. The initial-day indicator comes from actual cached daily states, with a conservative `10⁻⁷` guard around the threshold for Float32 display rounding. Ambiguous indicators make duration unavailable; they do not alter authoritative Float64 persistence. No wet spells means the duration is undefined, not a fabricated zero. Maximum within-year longest duration and mean annual longest duration are named separately; neither is a claim of a continuously simulated ten-year wet spell.

## Area-weighted ranks and upper-area classes

Positive persistence values are sorted in descending order. An exact-value tie receives `(original area strictly above + half the tied original area) / total original analysis area`. The ascending relative rank is one minus that fraction. Exact zero is a separate rank-zero class. The high class at the primary 20% boundary uses a descending midrank no greater than 0.20. Equality belongs to the upper class, and ties are never split by face ID. Actual classified area can therefore differ from exactly 20%.

The identical procedure is repeated at 10% and 30% as a decision-boundary sensitivity analysis. These alternative boundaries are not extra physical moisture thresholds. Weighted rank association is explicitly a weighted Pearson correlation of the declared zero-separate area ranks; a constant-rank input gives an unavailable correlation. Area-weighted Jaccard is intersection area divided by union area, with an empty union reported as unavailable rather than one.

## Support and classification stability

The six climate cases comprise **three models within each of two separate scenarios**. High-class frequencies across these designed cases are descriptive counts, not probabilities or six independent ensemble members. A location has relatively high support only if at least five of six cases classify it high in **each** period. Relatively low support requires no more than one of six cases high in each period. Other cases remain intermediate.

Here, “relatively low” means consistently outside the declared upper-area class. It does not mean the bottom quintile, a physically dry surface or a low deterioration risk. Under the strict membership-stability rules, stable high support necessarily becomes six of six high cases in each period, while stable low support becomes zero of six high cases. The five-of-six and one-of-six gates still distinguish unstable high/low support from intermediate evidence.

Classification stability concerns the high-versus-other membership, not equal absolute values or physical prediction accuracy. Five independently visible flags record membership changes:

1. **Models:** within either SSP, the three models disagree in either period.
2. **Scenarios:** a model's paired SSPs differ in either period.
3. **Parameters:** any representative-year case changes membership within the documented nine-cell wetting/drying experiment.
4. **Temporal sampling:** any 2026-versus-reference-period or 2046-versus-future-period case changes membership.
5. **Moisture threshold:** any representative-year case changes membership across 0.30, 0.40 and 0.50.

Any flag means unstable membership; all flags are disclosed separately, with their continuous quantities. They are not added into a weighted uncertainty score. The parameter and threshold experiments cover two representative years, not every year of both periods. Untested combinations are not implied.

Direction of future-minus-reference change is a separate question. Within each SSP, three-model agreement is classified as all increasing, all decreasing, all numerically unchanged or mixed. The `10⁻⁹` percentage-point tolerance handles floating-point noise; it does not establish physical insignificance. A location can stay relatively high while models disagree on the direction of change. Its purpose may remain Persistent Exposure Monitoring, with the mixed-direction evidence explicitly retained.

## Monitoring purposes

| Relative persistence support | Membership stability | Purpose |
|---|---|---|
| High in both periods | Stable | Persistent Exposure Monitoring |
| High in both periods | Unstable | Model Validation Monitoring |
| Low in both periods | Unstable | Exploratory Monitoring |
| Low in both periods | Stable, positive modeled exposure | Reference Monitoring |
| Neither declared high nor low | Any | Intermediate evidence |
| Zero supplied WDR or no modeled wetting | Any | Structural/model limitation; not a physically verified dry reference |
| Required evidence unavailable | Unknown | Unclassified; no invented purpose |

These are candidate monitoring **regions and purposes**, not deterioration probabilities or approved sensor installations. A stable category can still have a wide numerical response range; the evidence panel retains that distinction.

## Regions and specific candidate locations

Shared edges are reconstructed by welding **exactly identical** original coordinate triplets. Raw exported vertex indices contain duplicates, so index adjacency alone would fragment genuine neighbors. Distinct faces join only across a shared edge, with the same monitoring purpose and original orientation ID. Point contacts do not join regions. Coordinates, original face IDs and spatial registration are unchanged.

All connected components are exported. Automatic candidate eligibility requires a monitoring-purpose category, positive modeled exposure and at least two connected faces. The region center is an original-area-weighted mean of supplied centers, not an independently surveyed area centroid.

The default six-location plan reserves two Persistent Exposure, two Model Validation, one Exploratory and one Reference slot. Within each purpose, selection first favors an underrepresented original orientation group, then an underrepresented equal-third source-height band, then larger region area. It chooses the eligible original face nearest that region's center, subject to the original V7.3 minimum-distance convention of 3% of the analysis-vertex bounding-box diagonal. Exact distance ties use original face ID. Only one location is selected per region. These are explicit new categorical decision heuristics using the existing audited geometry and distance conventions; no fake V7.2 weighted-source record is constructed.

Unavailable categories or spacing conflicts leave documented unfilled slots. Quotas and rules are not tuned after seeing the outcomes. Alternative V7.2/V7.3 weighted strategies and their manual tools remain in Advanced Simulation. New plan edits retain valid face identity, source coordinates, separation checks and an explicit custom-plan label.

Purpose slots are processed in the declared order: Persistent Exposure, Model Validation, Exploratory and Reference. Earlier purposes therefore have spacing precedence. Region ordering uses the height band of its area-weighted center; representation counts and exported height bands use the actual selected source face. This is a transparent diversity heuristic, not a hard guarantee of every orientation or height band. Scalar persistence and difference values in the default plan use ACCESS-CM2/SSP5-8.5 and the two pooled periods; its scalar parameter range uses the corresponding 2046 experiment. Stability flags retain their broader six-case/twelve-sensitivity-case scope. The exports state these scopes explicitly.

## Field verification and interpretation

No supplied record establishes physical accessibility, masonry composition, probe contact, installation approval or actual deterioration. All generated candidates remain `fieldVerified: false`. Suggested moisture readings, local temperature/RH, rainfall exposure and post-rain drying observations are **future measurements**, not existing observations. Any future calibration requires independent measurement design, instrument checks, material characterization, appropriate weather forcing and held-out validation; no such module is implemented here.

The modeled index is dimensionless and physically uncalibrated. Temperature and RH already enter the implemented atmospheric VPD drying proxy. The model does not resolve masonry heat/moisture transport, sorption, capillary flow, condensation or calibrated material properties. The seven original provenance gaps remain documented in the existing methodology.
