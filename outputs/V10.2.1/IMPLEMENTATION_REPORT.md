# V10.2.1 — Playback layout stability

PR18 was verified merged before development. The focused branch `fix/v10-2-1-playback-layout` starts from latest main `2456a8dd632e66643bf2263fd9c9bbdb14af06ad`. PR18's head and that merged main have the same tree. No merge or deployment is performed by this patch.

## Change

The yellow loading paragraph was inserted into normal sidebar flow between the overview and current evidence. Loading also repeatedly rebuilt panel contents, and requested mode changes could clear or relabel the committed evidence before the next response arrived.

Only three existing presentation files change:

- `explorer-research-panel.css`: clip the existing polite live status outside visual flow; reserve stable title, configuration, numerical-row and interpretation space; use tabular numerals. No replacement banner, skeleton or loading card is introduced.
- `explorer-research-panel.js`: loading/status-only updates retain the current scientific DOM. Actual commits reconcile existing nodes in place; current callbacks are rebound, open disclosures/focus are retained, and reader scroll is preserved. Existing chart/finding calculations remain unchanged. An initial empty current container is invisible rather than a loading card.
- `explorer-research.js`: keep the committed mode/source/view alongside the committed frame, including during requested mode/experiment changes, scrubbing and reference return. Original requested/committed/rendered states remain distinct. Labels and scientific evidence advance together at the existing commit point.

The existing fixed playback toolbar remains the visible location for its small loading status and genuine errors. Background fetch, preloading, eight-entry caches, stale guards, sequence/speed, reduced motion, asynchronous render synchronization and error/retry logic are unchanged. Numerical color transitions retain their existing meaning and mapping.

## Measured result

| Measurement | Before | After |
|---|---:|---:|
|Loading-induced vertical displacement|52.875px|0px|
|Visible yellow loading box height|43.875px|No visible box|
|Maximum loading displacement across34 complete playback sequences|Not claimed|0px|
|Same-experiment committed heading/current/chart/finding anchors|Not claimed|0px maximum movement|
|Chart height change within those experiments|Not claimed|0px|

These are actual native Chrome159 measurements and screenshots at1440×900/DPR2, with a real annual2046 response held for500ms. The prior2026 map, values, configuration, legend and chart nodes remain unchanged while loading. All364 completed frame observations in the main suite retain exact SHA-256 of every displayed Float64-converted original-face value against independently decoded arrays. Changes in deliberate research mode/source content are separate from loading-induced motion.

## Validation actually performed

- 86 existing Node tests pass without edits: publication preservation, Grasshopper reference, all original scientific modes, actual recurrence/history/cache/leap-year logic and all V10.2 data/player/research-map/panel tests.
- 37 main native checks pass across34 cold/warm application-cache sequences and364 actual frame observations. Each pass includes annual Absolute/Rank/Change (21 each), pooled endpoints, complete39-event tour, all model/scenario/parameter/time/threshold experiments, actual nine-cell matrix, temporal membership, all five monitoring stages and three classification boundaries/change previews. Comparison/disagreement maps are checked too.
- Eight additional unrouted cold/warm browser sequences observe136 completed frames. Real browser HTTP-cache reuse is confirmed with an optional static server's explicit max-age600;83 CDP cache signals are observed (not a unique-request count). Source-intercepted vector tests do not claim browser HTTP-cache reuse.
- Native retained annual SVG click/keyboard callbacks, newly selected-face detail callbacks, latest-year matrix callbacks/open disclosure, and the300px sidebar's annual/leap2036 anchors pass. Genuine missing data retains scientific evidence and relative panel arrangement; its existing visible error reporting and native Play retry pass.
- Slow loading, actual manual Previous/Next/scrubbing, rapid delayed2045 then2044 stale release, reader scroll and loop wrap pass. Existing camera preservation uses its unchanged1e-7 tolerance.

The main and unrouted tests comprise500 completed playback observations of existing results, not500 new simulations. The short actual WebM shows all21 annual frames with the stable sidebar. See [validation summary](../../validation/v10.2.1/validation-summary.json) and [media](MEDIA.md).

## Scientific preservation

All4,653 baseline files were compared to actual merged-main Git blobs/modes:4,650 are byte-identical, exactly the three presentation files above change, and there are no missing or unexplained changes. All old outputs, validation evidence, tests, scientific arrays, original geometry/registration/29,468 IDs/areas, six climate datasets, worker/normalization/recurrence, monitoring rules/regions/candidates, exports, Advanced Simulation, Research Findings and Methodology remain exact. No new scientific configurations or supporting arrays are generated. The player file is entirely byte-identical.

The scientific map-resolution, palettes/scales, sequence/duration prefix and pure panel calculation helpers also remain exact. [Full preservation audit](../../validation/v10.2.1/preservation.json).

## Scope and recovery limits

This is a layout hotfix, not a new feature or redesign. Stable text slots reserve space for wrapped configurations and2036's missing pooled-comparison row; they contain no synthetic values. Intentional source changes can replace their scientific content. Genuine errors may change the pre-existing global error status height; they are not hidden or classified as loading banners.

Early harness attempts are retained: native camera roundoff, explicitly paused reduced-motion tour, heuristic-only HTTP caching and an overly broad genuine-error layout assertion were corrected in the harness. Loading displacement remains an exact-zero requirement, with no relaxed scientific comparison. No production changes followed the final complete playback run. Safari/WebKit was not rerun for this focused patch; no new Safari pass is claimed. Local browser measurements do not assert physical monitor handoff, production network latency or actual assistive-technology speech testing.

GitHub Pages remains static with repository-subpath loading verified. The optional validation scripts/server are never a required backend or build system.
