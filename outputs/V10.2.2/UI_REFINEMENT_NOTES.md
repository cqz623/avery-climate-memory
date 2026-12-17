# V10.2.2 UI refinement notes

The central question remains **Where should we monitor historic masonry under uncertain future climate conditions?** The existing three modes now read as steps in that investigation, without a new tutorial or research direction.

## Floating playback dock

The same existing player DOM is positioned inside the visualization as a centered floating card. Desktop width is capped at 680px with responsive side clearances, a light background, subtle shadow/border and rounded corners. The desktop height is 88px; narrow mobile uses 104px with clean internal wrapping. Current state and timeline share the first desktop row, essential actions occupy the second, and a quiet fixed status/tour-action line retains error messages and explicit tour resume/restart. Previous/Next use compact visual chevrons while their original accessible names and actions remain. Play/Pause retains a fixed button width.

The viewer has a header and canvas, with no permanent playback footer row. The dock stays attached and fixed in size across frames, modes, loading states and source changes. There is no repeated entrance animation. Every player operation, original timing, cache, preload, reduced-motion preference and stale-request guard remains in the byte-identical player module.

## Architectural framing

Recovering the old 108px desktop footer space enlarges the actual canvas. The existing Explore camera fitter reads the floating dock bounds and reserves its bottom clearance when fitting the recovered canvas. This avoids covering the building while retaining at least its prior actual raster size; geometry is never scaled or distorted. Camera direction, field of view, registration and fitting equations remain. Advanced retains its previous fitter. Renderer sizing, pixel ratio, WebGL viewport/scissor and scientific color mapping are untouched.

The same camera persists during playback and comparison-view changes. Framing is fitted at loading/reset/resize, not per scientific frame. Before/after native-pixel measurements and occlusion evidence are in the validation report.

## One research story

The left tabs carry restrained 01/02/03 cues with the original accessible tab names. The right panel identifies the corresponding step:

| Step | Research question | Presentation emphasis |
|---|---|---|
|01 Persistence|Where does moisture persist?|Actual annual chart, pooled change and within-case spatial overlap|
|02 Uncertainty|Where and why do predictions disagree?|One active experiment response chart, distinct evidence and an actual-data interpretation|
|03 Monitoring|Where should we monitor?|Documented entities, original purpose allocation and the reference candidate plan|

The masthead subtitle and mode introductions are shorter. Routine Reset/Reference/Advanced actions are visually quieter. The duplicate current-frame text in the left header is de-emphasized; current state remains clear in the dock, map legend and scientific summary. Small legend cards and their full scope disclosures remain.

## A simpler research panel

The default sequence is a small step label, main question, one explanatory sentence, compact current scientific summary, one primary chart/diagram, concise findings and a labeled takeaway. Exact configuration, numerical evidence and scope remain accessible.

Annual Persistence keeps its actual 21-point chart. Secondary pooled bars move into a disclosure while the exact pooled change and original within-case footprint overlap are easy to scan. Long-term Comparison still has the two actual pooled periods, with annual context secondary.

Uncertainty keeps the selected experiment’s actual response chart. The additional pooled-direction chart and detailed question/scope are secondary disclosures. Parameter matrices, temporal overlap, threshold response and all comparison controls retain their existing scientific values and callbacks.

Monitoring retains 29,468 original faces → 1,136 connected regions → 626 eligible regions → 6 reference proposals. These are analytical entities, not progressive geometry reduction. Purpose allocation 2 Persistent Exposure / 2 Model Validation / 1 Exploratory / 1 Reference is shown directly from the existing counts. Six is the archived reference budget under quotas, eligibility and spacing constraints; it is not a newly optimized sensor count. All proposals require on-site verification. Category distribution is secondary during decision formation and primary in classification sensitivity. Original transition evidence and candidate buttons/coordinates remain.

## Preservation and scope

No scientific values, findings, axes, scales, frame states, recurrence, uncertainty experiments, classifications, candidate locations or exports change. Full source/configuration strings remain available in quieter styling. The V10.2.1 nonvisual loading status, committed-context retention, in-place panel reconciliation, focus/disclosure and reader-scroll handling are preserved. Selected-face/detailed evidence remains secondary and operational. Research Findings and Methodology scientific content is byte-identical.

No required backend, service, API key or build system is introduced. This branch is for review; it does not merge or deploy automatically.
