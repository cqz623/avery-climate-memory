# V10.2.5 actual media

Actual installed-Chrome captures of the static site under the repository subpath. Before uses immutable merged PR #22 main `1ecdd8529137e2d957930acabe8ca05b1473c838`; after uses the final reviewed runtime identified by the [native report](../../validation/v10.2.5/after/results.json). No scene or chart is reconstructed for these images.

## Three research modes before and after

| Mode and width | Before | After |
| --- | --- | --- |
| Persistence · 1440px | [Before](../../validation/v10.2.5/before/hierarchy-1440-persistence.png) | [After](../../validation/v10.2.5/after/hierarchy-1440-persistence.png) |
| Uncertainty · 1440px | [Before](../../validation/v10.2.5/before/hierarchy-1440-uncertainty.png) | [After](../../validation/v10.2.5/after/hierarchy-1440-uncertainty.png) |
| Monitoring · 1440px | [Before](../../validation/v10.2.5/before/hierarchy-1440-monitoring.png) | [After](../../validation/v10.2.5/after/hierarchy-1440-monitoring.png) |
| Persistence · 390px | [Before](../../validation/v10.2.5/before/hierarchy-390-persistence.png) | [After](../../validation/v10.2.5/after/hierarchy-390-persistence.png) |
| Uncertainty · 390px | [Before](../../validation/v10.2.5/before/hierarchy-390-uncertainty.png) | [After](../../validation/v10.2.5/after/hierarchy-390-uncertainty.png) |
| Monitoring · 390px | [Before](../../validation/v10.2.5/before/hierarchy-390-monitoring.png) | [After](../../validation/v10.2.5/after/hierarchy-390-monitoring.png) |

## Redesigned annotations

[Original question-mark example](../../validation/v10.2.5/before/contextual-explanations.png) · [Refined info/card example](../../validation/v10.2.5/after/contextual-explanations.png)

**Persistence**: [closed](../../validation/v10.2.5/after/persistence-help-hidden.png), [hover](../../validation/v10.2.5/after/persistence-help-open-hover.png), [click](../../validation/v10.2.5/after/persistence-help-open-click.png).

**Uncertainty**: [closed](../../validation/v10.2.5/after/uncertainty-help-hidden.png), [hover](../../validation/v10.2.5/after/uncertainty-help-open-hover.png), [click](../../validation/v10.2.5/after/uncertainty-help-open-click.png).

**Monitoring**: [closed](../../validation/v10.2.5/after/monitoring-help-hidden.png), [hover](../../validation/v10.2.5/after/monitoring-help-open-hover.png), [click](../../validation/v10.2.5/after/monitoring-help-open-click.png).

## Representative final captures

![Simplified Uncertainty hierarchy](../../validation/v10.2.5/after/hierarchy-1440-uncertainty.png)

![Refined annotation card](../../validation/v10.2.5/after/monitoring-help-open-hover.png)

![Narrow-screen Parameters controls](../../validation/v10.2.5/after/local-controls-390-parameters-wetting.png)

## Evidence and scope

The final directory includes all source/axis local-control cases at 390px and 768px, contextual archive actions, native Reset/Return controls, actual-pixel DPR1/2 layouts, selected-candidate and orbit views, and original delayed-response/error behavior. Exact screenshots and media hashes are indexed by the [main native results](../../validation/v10.2.5/after/results.json). Supplemental chart/matrix screenshots are in [detail results](../../validation/v10.2.5/details/results.json).

The [source/media guard](../../validation/v10.2.5/source-guard.json) verifies the files actually tested. [Attempt history](../../validation/v10.2.5/ATTEMPTS.md) distinguishes initial harness assumptions, real narrow-layout and own-trigger fixes, and any superseded source snapshots from final acceptance.

Heading comparisons distinguish all rendered open content from the initial visible viewport. Simplification can bring a useful question or final result into view sooner; a higher initial viewport heading count alone is not evidence of more overall clutter. See [HIERARCHY_REFINEMENT.md](HIERARCHY_REFINEMENT.md) for actual measurements.

Final coverage:18 normal before screenshots plus one architecture-isolation raster;84 final main screenshots plus two detail screenshots. No new recordings were produced for this UI-only refinement.
