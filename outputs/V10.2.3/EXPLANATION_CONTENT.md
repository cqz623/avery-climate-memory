# V10.2.3 contextual explanation content

The following 45 definitions are the actual browser catalog in `explorer-help.js`, reviewed for consistency with the unchanged scientific methodology. They are hidden by default in the website. A small question-mark button reveals one shared floating annotation on hover, focus or click; mouse leave, blur, Escape or an outside action dismisses it. Definitions do not alter scientific data, frame selection or playback.

Meanings come first, followed by purpose or scope. Required categories distinguish relative support and membership stability from physical moisture, dryness, safety or prediction accuracy. Own-experiment normalization, representative-year scope and the original reference budget remain explicit.

## Persistence

Key: `persistence`

How often the modeled response counts as wet over valid simulated days.

It combines weather and response history, rather than rainfall alone. The response is a dimensionless, uncalibrated indicator, not measured material moisture.

## Uncertainty

Key: `uncertainty`

How results change across tested models, scenarios, parameters, time samples and wet-day definitions.

It identifies predictions that need verification; it does not mean the research is invalid or give a probability of error.

## Monitoring

Key: `monitoring`

Uses persistence and uncertainty evidence to propose field-observation locations.

Measurements can check repeated exposure and test less settled predictions. Proposed locations still require on-site verification.

## Annual Evolution

Key: `annualEvolution`

Plays the actual simulated years from 2026 through 2046, one year at a time.

Look for changing wet-day shares and relatively stable spatial patterns. These are computed annual results, not blended endpoints.

## Long-term Comparison

Key: `longTermComparison`

Compares the archived 2026–2035 and 2037–2046 pooled periods.

Pooled evidence differs from an individual year. The actual year 2036 belongs to neither pool.

## Absolute persistence

Key: `absolute`

The percentage of valid simulated days whose modeled response meets or exceeds the selected wetness threshold.

It describes modeled wet-day frequency, not measured masonry moisture or deterioration probability.

## Relative Rank

Key: `relativeRank`

A location’s position relative to the rest of the analyzed building, weighted by original face area.

Equal values share a rank and zero response stays separate. A high rank is not a calibrated physical moisture value.

## Change

Key: `change`

The displayed comparison minus its stated reference, in percentage points.

Annual Evolution uses 2026 as its baseline; Long-term Comparison uses future pool minus reference pool. Percentage points are not relative percent change.

## Climate Model

Key: `climateModel`

Compares responses from three climate models under compatible conditions.

Look for both magnitude and spatial agreement. Each experiment retains its own climate normalization, which limits cross-model interpretation.

## Scenario

Key: `scenario`

Compares two climate-pathway realizations with the same model, period and response assumptions.

Weather variability and each experiment’s normalization remain. This does not isolate emissions forcing or assume SSP5-8.5 is wetter.

## Parameters

Key: `parameters`

Tests the response to wetting and drying assumptions.

One-factor views keep the other coefficient fixed; the matrix uses nine actual combinations. These are model assumptions, not calibrated material properties.

## Time

Key: `time`

Compares an actual annual sample with its matching archived pooled period.

A single year can differ from a multi-year pattern. The simulated leap year 2036 has no matching pooled comparator.

## Threshold

Key: `threshold`

Sets how large the modeled response must be for a day to count as wet.

Changing θ changes qualifying-day counts, not the underlying daily response. It is not a measured material-moisture threshold.

## Wetting assumption α

Key: `wetting`

Controls the response to the model’s wetting input.

The three executed settings hold drying fixed at β0.20. Their differences describe sensitivity, not measured absorption rates.

## Drying assumption β

Key: `drying`

Controls the model’s drying response.

The three executed settings hold wetting fixed at α0.15. Their differences describe sensitivity, not calibrated masonry drying rates.

## Model spread

Key: `modelSpread`

The largest minus smallest persistence across the three displayed compatible model responses, in percentage points.

A larger spread means greater variation among these tested responses. It is separate from direction or membership disagreement.

## Membership change or disagreement

Key: `membership`

Shows where membership in the relative upper-20% footprint changes between the declared conditions.

This is a spatial classification comparison, separate from response magnitude and predictive accuracy.

## Tested response range

Key: `range`

The maximum minus minimum persistence over the configurations named in this view.

This is variation across executed assumptions, not a confidence interval or a new combined uncertainty score.

## Scenario difference

Key: `scenarioDifference`

SSP5-8.5 persistence minus SSP2-4.5 under the same model and pooled period, in percentage points.

Both are own-normalized scenario realizations; the difference does not isolate an emissions-forcing effect.

## Difference from the parameter reference

Key: `parameterDifference`

The active response minus α0.15 / β0.20 in the same representative year, in percentage points.

The spatial pattern shows sensitivity to the stated assumption; it is not a measured material-property difference.

## Persistent Exposure Monitoring

Key: `persistentExposure`

High relative persistence support in both archived periods, with stable membership across tested assumptions.

Monitoring here checks repeated exposure. The modeled classification is not a field measurement.

## Model Validation Monitoring

Key: `modelValidation`

High relative support in both periods, but membership changes under at least one tested assumption.

Measurements here help test a less settled prediction. The category itself does not establish model accuracy.

## Exploratory Monitoring

Key: `exploratory`

Lower relative support in both periods, with changing membership under tested assumptions.

These locations can investigate behavior outside the most consistently high group; they are not simply another high-persistence target.

## Reference Monitoring

Key: `reference`

Lower relative support and stable membership, with positive modeled exposure.

Comparison locations help interpret differences across the building. Reference does not mean physically dry or safe.

## Intermediate evidence

Key: `intermediate`

Mixed or partial support that does not meet the declared high- or low-support pattern in both periods.

It does not strongly support one monitoring purpose under the existing rules.

## No modeled wetting mechanism

Key: `noWetting`

Original wind-driven-rain input is zero, or every supported modeled mean response is zero.

This is a model limitation or modeled-zero condition, not proof of physical dryness on site.

## Evidence unavailable

Key: `evidenceUnavailable`

The available inputs or tested results do not support an interpretation here.

Missing evidence is not zero wetness and does not imply safety.

## What am I looking at? — Persistence

Key: `overviewPersistence`

The building colors show actual modeled wet-day persistence, rank or change for the selected view.

Look for areas that remain relatively high across years. The chart separates individual annual samples from pooled-period evidence.

## What am I looking at? — Uncertainty

Key: `overviewUncertainty`

Colors show a response or a distinct comparison as one tested assumption changes.

Look for locations that shift across experiments and may need verification. Spread, direction and membership answer different questions.

## What am I looking at? — Monitoring

Key: `overviewMonitoring`

The stages explain how persistence and uncertainty evidence lead to the archived reference plan.

Look at the purpose of each category and the six proposed locations. These are computational proposals requiring field checks.

## Annual persistence chart

Key: `chartAnnual`

Horizontal axis: actual year. Vertical axis: original-area-weighted annual persistence (%). Dashed lines are pooled summaries.

Read individual weather-year variation separately from pooled change; the line is not a fabricated smooth climate trend.

## Pooled-period comparison chart

Key: `chartPooled`

The bars show original-area-weighted modeled persistence for the two archived periods, on the same absolute scale.

Their difference is future minus reference in percentage points; neither bar is an individual simulated year.

## Experiment response chart

Key: `chartResponses`

Rows are executed configurations; bar length is original-area-weighted persistence on a common percentage scale.

Compare their actual response magnitudes. These bars are not probabilities that a prediction is wrong.

## Annual-to-pool overlap chart

Key: `chartTemporal`

Horizontal axis: actual year. Vertical axis: area-weighted overlap of its upper-20% footprint with the matching pool.

High overlap means similar spatial membership, not equal moisture amounts or validated accuracy. The gap at 2036 is an unavailable comparator.

## Monitoring-purpose decision diagram

Key: `diagramMonitoring`

The counts identify original faces, connected regions, eligible regions and reference candidate locations.

They explain the existing method, not progressive geometry reduction or an invented optimization history.

## Monitoring category area chart

Key: `chartCategory`

Each segment is the share of original analyzed face area assigned to a monitoring category.

The colors identify purposes, not an ordered risk score. Alternate boundaries are sensitivity previews and do not move the reference candidates.

## Nine-condition mean face range

Key: `parameterRange`

Each surface has a largest-minus-smallest persistence across the nine actual wetting/drying combinations.

This 2046 finding is the original-area-weighted mean of those surface ranges. It is not a range of building-wide means or a confidence interval.

## Nine-configuration parameter matrix

Key: `parameterMatrix`

Columns vary wetting α and rows vary drying β; each cell is an actual executed response in the same representative year.

Compare the cells with the outlined reference. The matrix is sensitivity evidence for 2026 or 2046, not a multi-year confidence interval.

## Pooled future minus reference

Key: `pooledChange`

The future pool’s modeled wet-day share minus the reference pool’s share, in percentage points.

It summarizes the two archived periods and is distinct from a single-year difference or a relative percent change.

## Within-case spatial overlap

Key: `spatialOverlap`

How much the two periods’ relative upper-20% footprints share within one climate case, weighted by original face area.

Similar footprints can coexist with different wet-day percentages. This is not agreement among all models or physical validation.

## Direction agreement map

Key: `directionAgreement`

Each surface shows whether the three tested models all increase, all decrease, remain numerically unchanged, or have mixed directions of pooled-period change.

These are nominal agreement classes. The associated finding reports the area with mixed directions; neither is an error probability.

## Direction disagreement

Key: `directionDisagreement`

The share of analyzed area where the three tested models do not agree on the direction of pooled-period persistence change.

Increasing, decreasing and numerically unchanged are distinct directions. Disagreement is not an error probability.

## Final candidate monitoring plan

Key: `candidatePlan`

Six original computational proposals cover two Persistent Exposure, two Model Validation, one Exploratory and one Reference purpose.

Six is the reference budget under the original quotas, eligibility and spacing rules, not a proven optimal sensor count. Every location needs on-site verification.

## Decision Formation

Key: `decisionFormation`

Plays the documented analytical stages from persistence and uncertainty to classification, connected regions and the six reference proposals.

The stages explain an existing decision method; they do not simulate candidate optimization or simplify the original mesh.

## Classification Sensitivity

Key: `classificationSensitivity`

Tests the existing upper-area boundaries at10%,20% and30% using the original classification procedure.

Top20% remains the archived reference. Previewing another boundary does not replace or move the six reference proposals.

## Placement and accessibility

Markers annotate the existing mode tabs, selected investigation/map options, uncertainty sources, active overview, key charts, selected findings, category labels and original candidate plan. Repeated category labels are deduplicated at the first visible relevant label to avoid icon overload. Other options expose the corresponding definition when selected. Collapsed or offscreen evidence does not create orphan markers.

The help layer is fixed outside normal document flow and outside the changing scientific panel/control DOM. It neither inserts a persistent text panel nor rebuilds scientific charts. One tooltip uses a real button name, keyboard-focus behavior, aria-describedby association and Escape dismissal; there is no modal or focus trap. Placement scores alternatives against controls and key SVG/HTML charts, including the decision diagram and parameter matrix. It can temporarily overlay noncritical space when requested. Full content stays available within the viewport, including touch screens.

Native keyboard/hover/touch behavior and actual layout measurements are recorded in VALIDATION.txt. Automated checks do not constitute a formal assistive-technology speech or usability study.
