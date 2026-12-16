# V10.1 native browser evidence

These are actual local browser captures under `/avery-climate-memory/`, not mockups. Scientific-reference images and figures in older output trees are unchanged. Browser test reports identify the source-index fingerprints and exact dimensions.

## Before and after

The same 1440×900 CSS desktop workspace at DPR1:

| Merged V10.0 main | V10.1 default Monitoring |
|---|---|
| [Before screenshot](../../validation/v10.1/before/explorer/desktop-1440-dpr1-monitoring.png) | [After screenshot](../../validation/v10.1/after/interaction/01-default-monitoring.png) |

Camera framing, neutral context and analytical palette are intentional presentation changes. Numerical maps, original geometry and face registration are checked separately, rather than expecting these new Explore screenshots to be identical.

## Requested screenshot states

| State | Native capture |
|---|---|
| 1. Default Monitoring | [Open](../../validation/v10.1/after/interaction/01-default-monitoring.png) |
| 2. Reference Persistence | [Open](../../validation/v10.1/after/interaction/02-reference-persistence.png) |
| 3. Future Persistence | [Open](../../validation/v10.1/after/interaction/03-future-persistence.png) |
| 4. Signed Difference | [Open](../../validation/v10.1/after/interaction/04-difference.png) |
| 5. Selected-face temporal exploration | [Open](../../validation/v10.1/after/interaction/05-temporal-exploration.png) |
| 6. Supported wetness-threshold sensitivity | [Open](../../validation/v10.1/after/interaction/06-threshold-sensitivity.png) |
| 7. Top10 classification preview | [Open](../../validation/v10.1/after/interaction/07-top10-preview.png) |
| 8. Top30 classification preview | [Open](../../validation/v10.1/after/interaction/08-top30-preview.png) |
| 9. Actual classification transitions | [Open](../../validation/v10.1/after/interaction/09-classification-transitions.png) |
| 10. Selected uncertainty source | [Open](../../validation/v10.1/after/interaction/10-uncertainty-source.png) |
| 11. Improved selected-location evidence | [Open](../../validation/v10.1/after/interaction/11-evidence-panel.png) |
| 12. Desktop, laptop, tablet and mobile | [1440 DPR2](../../validation/v10.1/after/interaction/12-layout-1440-dpr2.png), [1280 DPR2](../../validation/v10.1/after/interaction/12-layout-1280-dpr2.png), [768 DPR1](../../validation/v10.1/after/interaction/12-layout-768-dpr1.png), [390 DPR2](../../validation/v10.1/after/interaction/12-layout-390-dpr2.png) |

## Four actual workflow recordings

Playwright records real browser frames and native input actions. The files are WebM videos; download/open them with a compatible player if the repository preview does not play them inline.

1. [Stable spatial pattern](../../validation/v10.1/after/interaction/recordings/workflow-1-stable-spatial-pattern.webm): candidate selection, real pooled endpoints, Difference and relative rank.
2. [Temporal sampling](../../validation/v10.1/after/interaction/recordings/workflow-2-temporal-sampling.webm): actual annual points, daily record, date and clipped window.
3. [Classification robustness](../../validation/v10.1/after/interaction/recordings/workflow-3-classification-robustness.webm): top10/20/30, changed classes, candidate stability and reference reset.
4. [Uncertainty diagnosis](../../validation/v10.1/after/interaction/recordings/workflow-4-uncertainty-diagnosis.webm): model-validation location and five distinct evidence sources.

## Raster verification

[Workflow results](../../validation/v10.1/after/interaction/results.json) include actual silhouette measurements at multiple sizes. [Rendering results](../../validation/v10.1/after/rendering-v101/results.json) include all-face source comparisons, analytical palette samples, drawing-buffer/GL viewport/scissor state, DPR1/2 captures and nonaccumulating geometry. These raster checks supplement DOM dimensions and projected coordinates.
