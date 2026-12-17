# V10.2.4 implementation report

V10.2.4 refines the existing research interface so each Uncertainty experiment can be understood and played independently, Avery Hall remains the visual subject, and the six proposed monitoring locations are easier to recognize. It reuses the existing scientific frames and adds no research experiments or simulation models.

Development starts from main `c54ae1476b7d8b4c22225571a0dda9d2467c21ed`, the merged PR #21 / V10.2.3 revision. [PREREQUISITE.json](PREREQUISITE.json) records the prerequisite verification and the new `feature/v10-2-4-independent-research` branch. The implementation is prepared for review, without automatic merge or deployment.

## Independent uncertainty playback

Climate Model, Scenario, Parameters, Time and Threshold remain the five research sources. They are visible as compact secondary tabs, with Wetting α / Drying β tabs inside Parameters. Choosing a source or one-factor axis cancels the previous presentation intent, requests its first supported frame and plays only that local sequence, subject to reduced-motion preference.

The local sequences are three climate models, two scenarios, three wetting settings, three drying settings, 21 actual annual samples and three thresholds. Playback ends at the last frame and stays on its source. Local progress, Play/Pause, Previous/Next, Restart, speeds and Loop remain in the compact floating dock. Manual scrubbing pauses. Changing a model, scenario, representative year or comparison view also pauses and updates only the relevant experiment.

The visible primary Tour, Resume Tour and Restart Tour actions are removed. The unchanged archived 39-event descriptor sequence and legacy player API remain available for historical compatibility; no scientific data or recorded research artifacts are deleted. [INDEPENDENT_PLAYBACK.md](INDEPENDENT_PLAYBACK.md) explains the API, exact sequence scope, cancellation and scheduling behavior.

The nine-cell parameter matrix remains secondary. Selecting one actual matrix cell produces a paused, single-frame inspection with its actual two-coefficient configuration and matrix chart. It does not automatically play the matrix, switch axes or reuse unrelated one-factor bars. The Wetting and Drying tabs return to their respective three-frame sequences.

Persistence retains actual 2026–2046 playback, absolute/rank/change views and pooled-period comparison. Monitoring retains its coherent five-stage decision formation and classification sensitivity.

## Research communication

The existing three directions still lead from modeled persistence, through uncertainty, to proposed field monitoring. The right panel now presents the stable research question and one concise explanation without requiring a tooltip. Each uncertainty explanation states the varied factor and the essential held conditions. During playback, configuration, numbers, chart highlights and short interpretation follow the committed scientific frame.

Default numerical display uses readable precision, generally two decimals. Source numbers, data attributes, chart geometry, detailed evidence and exports retain their authoritative values; exact configuration and statistics remain available in the existing disclosures and titles. Delayed requests retain the committed content rather than displaying a temporary loading panel.

Map controls and legends distinguish “Individual response” from comparison maps. The 2036 Time frame is labeled as an actual individual response with no pooled comparator. Scientific palettes, zero treatment, signed differences, nominal categories and fixed scales remain unchanged. Absolute persistence retains its fixed 0–100% domain, and Relative Rank remains the existing clearly named spatial-rank option. No per-frame rescaling or new contrast exaggeration is introduced.

All 45 on-demand definitions from V10.2.3 remain byte-exact. Only the help-anchor mapping changes to follow the new Wetting and Drying buttons. Hover, focus, click and dismissal behavior stay in the existing help system.

## Architectural hierarchy and final candidates

Existing context geometry and coordinates are retained. Two display-only material colors are lightened: neighboring masses use `#e8e6df` and edges use `#d3d0c6`. Context remains unlit, muted, nonanalytical and excluded from Explore picking, with its existing draw order that preserves Avery’s analytical surfaces. Advanced keeps the original context behavior. No additional geometry, survey or neighboring buildings are created.

The original six candidate points receive their existing category colors. A separate [numbered-label module](../../explorer-candidate-labels.js) and [stylesheet](../../explorer-candidate-labels.css) display 01–06 in plan order at the final Monitoring stage. The points keep their exact original face IDs and positions. Label offsets avoid collisions and controls while SVG leaders retain the exact projected face anchors. The buttons select an original face without changing camera focus. The module accepts partial visibility/selection updates, runs projection updates only while visible, and cleans up its animation frame and listeners.

The candidate list uses the same numbering and category colors. The compact four-purpose graphic remains open by default throughout decision formation, with user disclosure choices retained between frames. It shows the existing 2 Persistent Exposure, 2 Model Validation, 1 Exploratory and 1 Reference allocation. The existing progression remains 29,468 original faces → 1,136 connected regions → 626 eligible regions → 6 candidates, with an explicit distinction between these analytical entities.

The final takeaway is concise: monitor relatively persistent locations while including observations that can test uncertain predictions and provide comparisons. The interface continues to state that all six computational candidates require on-site verification.

## Files and integration

| File | Presentation or interaction change |
| --- | --- |
| `explorer-playback.js` | Explicit local-entry autoplay, local dock identification, default omission of legacy tour controls |
| `explorer-research.js` | Controller/source/axis controls, manual matrix inspection and map-kind text; scientific planner and resolver preserved |
| `explorer-research-panel.js` | Essential questions/conditions, concise numbers and chart communication, candidate purposes and numbering |
| `explorer-research-panel.css`, `explorer-v102.css` | Restrained hierarchy and compact source/axis controls; floating dock retained |
| `explorer-ui-v102.js` | Candidate color/label integration, independent-playback instruction and visibility/selection lifecycle |
| `explorer-context.js` | Two muted display-material colors |
| `explorer-help.js` | Existing definition anchors mapped to the one-factor tabs; all 45 definitions unchanged |
| `explorer-candidate-labels.js`, `explorer-candidate-labels.css` | New display-only projected annotations |
| `tools/v102/build-site.cjs`, `index.html` | Two new static asset tags through the existing reproducible builder |

The existing bridge, camera fit, renderer sizing and DPR handling remain unchanged. The website stays a static GitHub Pages application with relative repository-subpath assets, no backend, API key or additional runtime dependency.

## Scientific preservation and validation

No new scientific experiment, bulk simulation or array-generation job is run for this refinement. Node scheduling/map tests and static audits execute no scientific worker. Native selection checks retain the original interactive single-face history path, which may call the unchanged history worker; this does not generate new archived research arrays. Existing inputs, arrays, geometry and registrations, face IDs/areas, normalization, coefficients, thresholds, classifications, connected regions, eligibility, six candidate entities, scientific figures, exports and validation tolerances are preserved. Advanced Simulation, Research Findings, Methodology and detailed selected-face evidence remain available.

[SCIENTIFIC_PRESERVATION.md](SCIENTIFIC_PRESERVATION.md) documents the independent source/data audit. The focused deterministic scheduling and original-array test group completed 56 passing tests with zero failures or skips. These checks cover the six local sequences, waits beyond completion, local loop/restart/scrubbing, reduced motion, stale load/render rejection and exact original map vectors. No browser-rendering claim is inferred from those Node checks.

The consolidated executed Node and native-browser outcomes are recorded in [VALIDATION.txt](VALIDATION.txt), with actual screenshots and recordings in [MEDIA.md](MEDIA.md). [VISUAL_CLARITY_REVIEW.md](VISUAL_CLARITY_REVIEW.md) records the structured readability audit as an interface review, not a formal user study. Earlier diagnostic captures are distinguished from final acceptance evidence.

## Interpretation limits

The modeled response is a dimensionless, uncalibrated indicator, not measured material moisture or deterioration probability. Scenario differences retain weather variability and own-experiment normalization and do not isolate emissions forcing. Spread, direction, membership, parameter sensitivity and temporal sampling remain distinct evidence. Proposed locations are computational candidates, not installed sensors or field-validated damage locations.

The patch does not add calibration, physical measurements or site-survey evidence. Browser/assistive-technology coverage and any unavailable environments are stated in the final validation record, with no claims for unexecuted checks.

Final acceptance: 104 Node tests, 65 main native checks, two Advanced/Explore and two detailed chart/matrix checks passed. All 64 complete playback frames retain all 29,468 source values exactly; nine cycles show zero dock/loading/critical-anchor displacement. Final media include 62 main screenshots, two supplemental detail screenshots and five actual browser recordings. WebKit launch was attempted but crashed before opening a page; no WebKit pass is claimed.
