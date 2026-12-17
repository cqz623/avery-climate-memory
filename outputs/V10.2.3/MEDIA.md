# V10.2.3 media

All screenshots come from the installed Chrome run on the production static site under `/avery-climate-memory/`. Images are actual captures, not illustrations. Before images use the immutable merged-main source; after images use the final reviewed V4 runtime. Full hashes and measurements are in [native results](../../validation/v10.2.3/after/results.json) and [source/media guard](../../validation/v10.2.3/source-guard.json).

## Main three-mode comparison

| Mode | Merged main | Help closed | Hover explanation | Click explanation | Surrounding context |
| --- | --- | --- | --- | --- | --- |
| Persistence | [Before](../../validation/v10.2.3/before/persistence-desktop-dpr2.png) | [Closed](../../validation/v10.2.3/after/persistence-help-hidden.png) | [Hover](../../validation/v10.2.3/after/persistence-help-open-hover.png) | [Click](../../validation/v10.2.3/after/persistence-help-open-click.png) | [Context](../../validation/v10.2.3/after/persistence-surrounding-context.png) |
| Uncertainty | [Before](../../validation/v10.2.3/before/uncertainty-desktop-dpr2.png) | [Closed](../../validation/v10.2.3/after/uncertainty-help-hidden.png) | [Hover](../../validation/v10.2.3/after/uncertainty-help-open-hover.png) | [Click](../../validation/v10.2.3/after/uncertainty-help-open-click.png) | [Context](../../validation/v10.2.3/after/uncertainty-surrounding-context.png) |
| Monitoring | [Before](../../validation/v10.2.3/before/monitoring-desktop-dpr2.png) | [Closed](../../validation/v10.2.3/after/monitoring-help-hidden.png) | [Hover](../../validation/v10.2.3/after/monitoring-help-open-hover.png) | [Click](../../validation/v10.2.3/after/monitoring-help-open-click.png) | [Context](../../validation/v10.2.3/after/monitoring-surrounding-context.png) |

## Representative captures

Persistence, with explanation closed:

![Persistence with context and hidden explanation](../../validation/v10.2.3/after/persistence-help-hidden.png)

Uncertainty, with explanation requested:

![Uncertainty explanation on hover](../../validation/v10.2.3/after/uncertainty-help-open-hover.png)

Monitoring, with explanation requested:

![Monitoring explanation on hover](../../validation/v10.2.3/after/monitoring-help-open-hover.png)

## Detailed guidance and narrow-screen evidence

[Annual chart explanation](../../validation/v10.2.3/after/detail-chartAnnual-help-open.png), [monitoring-purpose diagram](../../validation/v10.2.3/after/detail-diagramMonitoring-help-open.png), [model-validation category](../../validation/v10.2.3/after/detail-modelValidation-help-open.png), [candidate plan](../../validation/v10.2.3/after/detail-candidatePlan-help-open.png), [camera orbit with context](../../validation/v10.2.3/after/surrounding-context-orbited.png), [closed-legend regression](../../validation/v10.2.3/after/monitoring-legend-closed-no-orphans.png), [390px touch help](../../validation/v10.2.3/after/touch-help-open-390-dpr2.png).

The final run includes 49 screenshots across 1440×900, 1280×800, 768×900 and 390×844 at DPR 1 and 2, each in all three modes. Layout files follow `layout-{width}-dpr{ratio}-{mode}.png` in [the final media directory](../../validation/v10.2.3/after). Architecture silhouettes and pixel comparisons are recorded separately; all eight viewport/DPR cases had zero dock-covered architecture pixels.

## Actual playback recording

[Watch real full annual playback (WebM)](../../validation/v10.2.3/after/recordings/floating-dock-real-playback.webm): 8.92 seconds, 1440×900, all 21 production years, 2,012,392 bytes. SHA256 `0387c0dfebe84d6dfe14c5173d6afe5fb02145349e2875ecfcbf8f222f2d046a`.

All four actual sequence cycles were validated, totaling 68 scientific frames and 2,099 native animation samples. Each frame retains all 29,468 original analytical values. The video is an additional visual record of annual playback; it does not substitute for the full per-frame checks.

## Diagnostics

[Attempts](../../validation/v10.2.3/ATTEMPTS.md) identifies earlier failed or diagnostic runs. Those files are retained for traceability and are not final acceptance captures. Final evidence is `after/results.json`, `integration.json` and `source-guard.json`.
