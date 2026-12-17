# V10.2.3 implementation report

V10.2.3 adds concise explanations that appear on request and makes the existing surrounding study geometry visible in Explore. Scientific inputs, calculations, Avery geometry, monitoring classifications and candidate locations remain unchanged.

The starting main revision is `cc592b59b9396748103f32af51a4f9918a9d813a`, the merged PR #20 / V10.2.2 baseline. Its merge status and the feature branch are recorded in [PREREQUISITE.json](PREREQUISITE.json). This release is prepared for pull-request review; no merge or deployment was performed.

## On-demand explanations

[explorer-help.js](../../explorer-help.js) contains 45 reviewed definitions for the research modes, investigations, map views, uncertainty sources, monitoring categories, charts, findings and final candidate plan. The complete browser copy is reproduced in [EXPLANATION_CONTENT.md](EXPLANATION_CONTENT.md).

Small question-mark buttons reveal one shared floating card on hover, keyboard focus or click. Pointer leave, blur, Escape and an outside action dismiss it. The card is hidden initially and stays outside the page layout. Its placement avoids the main controls, charts, monitoring decision diagram and parameter matrix. Marker visibility follows the actual anchor, scrolling and disclosure state, including closed `details` elements. Help hides outside Explore.

The help layer is separate from the existing scientific panel and controls. It reads DOM labels, selected values and bounds, then positions its own markers. It does not replace scientific nodes, change research state or call simulation methods. [explorer-help.css](../../explorer-help.css) styles only the new annotations.

Copy distinguishes the dimensionless, uncalibrated wet-day indicator from measured material moisture or deterioration probability. It retains own-experiment normalization, scenario variability, original-area weighting, tied ranks and the separate zero group. Monitoring purposes retain their distinct support and membership-stability meanings. Nominal direction-map classes are explained separately from mixed-direction area shares; the parameter finding explains the weighted mean of per-face ranges rather than a range of building-wide means.

## Surrounding context

[explorer-context.js](../../explorer-context.js) reuses the existing embedded `geomData.context` mesh, its edges and the original ground. No neighboring buildings are invented and no analytical faces are added. [CONTEXT_MODEL_NOTES.md](CONTEXT_MODEL_NOTES.md) records source counts, coordinates, registration, materials and limitations.

Muted unlit context materials remain secondary to Avery's scientific map. Context draws before Avery without writing depth and is excluded from picking in Explore. Original context coordinates, transforms, analytical registration, Avery camera fit and the existing ground/grade treatment remain intact. Entering Advanced restores the original materials, draw order, raycast properties and layer-checkbox behavior; returning to Explore restores the muted context.

The existing bridge is preserved as an exact byte prefix, followed by a marked display-only adapter. The static builder adds three asset tags and embeds that complete bridge in the regenerated page.

## Scientific preservation

The finalized [source audit](../../validation/v10.2.3/review.json) compares all 4,797 baseline Git files and modes. Of these, 4,794 remain exact. The only three changed baseline files are:

| File | Bounded presentation change |
| --- | --- |
| `index.html` | Three new asset tags and the mirrored appended display adapter |
| `tools/v102/build-site.cjs` | The same three asset tags |
| `tools/v102/explorer-bridge.js` | An appended context adapter after the complete original bridge |

Removing those exact additions reproduces the original protected source. All existing data, research outputs, methodology, exports, prior validation and tests remain exact. Embedded geometry, climate inputs and worker code are unchanged, as are the playback engine, map resolver, data loader, research panel and UI integration.

The original 29,468 face IDs and areas, six climate datasets, 21 annual frames, 83 scientific frame descriptors, 1,136 connected regions, 626 eligible regions and six candidate locations remain intact. Six complete runtime/build source digests are pinned; [source-guard.json](../../validation/v10.2.3/source-guard.json) confirms that the tested files match the final reviewed bytes.

## Validation results

| Evidence | Result |
| --- | --- |
| [Node regression log](../../validation/v10.2.3/node-regression.log) | 79 tests passed; no failures or skips |
| [Grasshopper/spatial regression log](../../validation/v10.2.3/grasshopper-regression.log) | 2 additional scientific tests passed |
| [Final native Chrome report](../../validation/v10.2.3/after/results.json) | 42 checks passed; no page errors |
| [Advanced/Explore integration](../../validation/v10.2.3/integration.json) | 2 supplemental checks passed |
| [Static preservation review](../../validation/v10.2.3/review.json) | Finalized and passed |

The browser run completed all 21 annual, 39 uncertainty-tour, five monitoring-decision and three classification-sensitivity frames: 68 committed scientific frames with 2,099 animation samples. Every cycle frame matched all 29,468 independently decoded expected face values, totaling 2,003,824 comparisons. Charts, labels, configurations, picking, all six candidate callbacks, original JSON/CSV exports, held-response behavior and error recovery passed.

All 30 required help keys were discovered and actually keyboard-focused; 36 distinct definitions were focused overall. This is separate from the source review of all 45 definitions. Hover, leave, focus, blur, actual Tab navigation, click, Escape, ARIA description links and Chrome-emulated touch were exercised. Hover and click produced zero measured layout displacement.

All three modes passed at 1440×900, 1280×800, 768×900 and 390×844, each at DPR1 and DPR2: 24 mode/viewport cases. No horizontal overflow, orphan disclosure markers, quarter-canvas rendering or dock coverage of measured Avery pixels remained. In the measured context-on/off raster comparison, all 281,076 interior Avery pixels were identical; 350,546 visible neighboring-context pixels were measured separately from ground. Real camera orbit and a context-only click preserved analytical values and selection.

The [validation summary](VALIDATION.txt) and [native validation record](../../validation/v10.2.3/VALIDATION.txt) provide details. [MEDIA.md](MEDIA.md) indexes 49 final screenshots and an 8.92-second recording of actual 21-year playback. Media hashes are verified in the source guard.

## Validation limits

The browser run used installed Google Chrome 159.0.8154.107 in headless automation with production data and real playback timers. Safari was not rerun. Touch checks used Chrome touch-event emulation, not physical mobile hardware. Keyboard behavior and ARIA associations were checked; screen-reader or other assistive-technology testing was not performed. Nine optional definitions were source-reviewed but were not individually focused in the final browser run.

This release adds interpretation and display context. It supplies no physical calibration, field validation, new geographic survey or measured building-condition evidence.
