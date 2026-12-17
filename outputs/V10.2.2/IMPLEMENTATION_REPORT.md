# V10.2.2 — Floating playback dock & research narrative

Developed on `feature/v10-2-2-floating-dock` from latest main `7420b22417d532d440cff830d9944829e67e380d`, after verifying PR19 was merged. This is a presentation/interaction refinement for review, with no automatic merge or deployment.

## Implemented

The full-width bottom strip is replaced by the same player inside a contained floating card. Desktop uses 680×88px; narrow mobile wraps at 362×104px. It retains Play/Pause, Previous/Next, Restart, timeline/current state, speed, Loop and explicit tour resume/restart. The existing player DOM and complete engine are unchanged. Fixed rows reserve status/tour space so loading and source transitions cannot change the dock footprint.

The left workspace now has a header and expanded canvas. The camera fitter reserves the measured dock clearance within recovered footer space, preserving building size without geometry scaling. Routine view actions and legends are visually quieter. The step tabs and matching sidebar labels make Persistence → Uncertainty → Monitoring explicit parts of the same monitoring question.

The right overview begins with a question and one concise explanation, followed by current evidence, one primary chart/diagram, concise findings and a labeled takeaway. Pooled/direction/category detail charts and scope remain available in secondary disclosures. Monitoring directly shows the original 2/2/1/1 purpose allocation, reference-budget/eligibility/spacing method and on-site verification requirement. Selected-location and archived scientific evidence remain available.

[Detailed UI decisions](UI_REFINEMENT_NOTES.md).

## Actual measured result

| CSS viewport / DPR | Floating dock | Actual architecture occluded |
|---|---|---:|
|1440×900 /1 and2|680×88px|0pixels|
|1280×800 /2|680×88px|0pixels|
|768×900 /1|440×88px|0pixels|
|390×844 /2|362×104px|0pixels|

At the same 1440×900/DPR2 view, actual architectural raster bounds increase from 749×537 to 780×553 CSS pixels in all three modes. Original mesh scale remains [1,1,1]. The dock is absolutely positioned inside the viewer with side clearances and a rounded border; there is no permanent third grid/footer row. The full high-DPI canvas and independent responsive sidebar remain operational.

Across all 68 completed annual/tour/decision/sensitivity frames and 2,096 native animation-frame observations: maximum dock footprint change 0px, loading-induced displacement 0px and same-experiment committed panel-anchor displacement 0px. These are observed browser bounds and actual screenshot-pixel measurements, not just DOM-presence checks.

## Validation actually performed

- 79 existing Node checks pass unchanged: lossless data/cache/loading, exact scientific map/sequence outputs, player lifecycle, panel calculation helpers and publication preservation. Two additional original spatial/Grasshopper tests pass at their unchanged tolerances:81 checks total. The complete older 456-test suite was not rerun for this visual patch.
- 31 final native Chrome checks pass with no page errors. Complete actual sequences cover 21 annual years, 39 uncertainty-tour events, five decision stages and three sensitivity boundaries. Every completed frame's 29,468-value vector matches independently decoded original arrays; frame labels, chart markers and scientific source values agree.
- Focused native checks exercise all uncertainty sources/views and model/scenario/period/year/axis settings, annual chart keyboard/click, source-keyboard navigation, tour exit/resume/restart, parameter matrices, selected-face/detailed evidence, original six candidates and JSON/CSV plan downloads.
- Five responsive/DPR cases across all three modes verify real dock/control bounds, readable unclipped labels, original high-DPI drawing-buffer/viewports, non-cropped building pixels and zero building/dock overlap. Play/Pause, stepping, Restart, scrub, speed and Loop remain usable.
- A held actual response retains prior evidence, camera, existing nodes and zero loading movement. Genuine error reporting remains visible and native Play retry succeeds. V10.2.1 stability behavior is preserved.
- 21 final principal screenshots, the three matched baseline screenshots and a 9.32-second real 1440×900 WebM are supplied. The recording contains the actual 21-year annual playback at 2×; it is not a mockup.

[Full native method/results](../../validation/v10.2.2/VALIDATION.txt) · [Structured validation](../../validation/v10.2.2/validation-summary.json) · [Media](MEDIA.md).

## Scientific and functional preservation

The independent final audit checks all 4,695 merged-main Git blobs/modes: 4,689 remain byte-identical; exactly six reviewed presentation files change. There are no missing, unexplained or unapproved new paths. Twelve exact code guards preserve scientific mapping, charts, numerical helpers, states, selected evidence, plan edits/exports and renderer behavior outside the framing inset.

Original geometry/registration, 29,468 face IDs/areas, six climate datasets, scientific formulas, annual arrays, experiments, classifications, 1,136 regions/626 eligible regions, six candidate locations, all exports, Advanced scientific logic and Research Findings/Methodology scientific content remain unchanged. No simulations or supporting scientific arrays are newly generated. Entire playback-engine, research-map and data-loader files remain exact. Comparable color scales and all scientific values/axes are preserved.

Changed existing paths are `explorer-v102.css`, `explorer-research-panel.css`, `explorer-research-panel.js`, `explorer-ui-v102.js`, `tools/v102/explorer-bridge.js`, and its synchronized inline addon in `index.html`. New paths contain only focused optional verification tools/tests, reports and actual evidence.

[Independent review and full preservation inventory](../../validation/v10.2.2/review.json).

## Limits and recovery

Tests use installed Chrome 159 with DPR1/2. Safari/WebKit, physical monitor handoff and actual Chrome page zoom were not rerun for this focused patch. Responsive viewport and native raster tests are distinct from those claims. This is not a formal first-time-user usability study or a new performance benchmark.

Development attempts are retained in diagnostics: direct-child disclosure selection and the original plan section's ancestor layers required harness corrections. An earlier full source version passed runtime checks before the final purpose-allocation wording; the authoritative final report is a complete clean run against final v3 source hashes. No scientific comparison or tolerance was relaxed.

GitHub Pages remains static and repository-subpath loading passes. No required backend, API key, build system or new research feature is introduced.
