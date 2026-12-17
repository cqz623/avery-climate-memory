# V10.2.4 actual media

These are actual installed-Chrome screenshots of the existing static application. Before captures use the immutable merged PR #21 main commit `c54ae1476b7d8b4c22225571a0dda9d2467c21ed`; after captures use the final runtime identified by the native report. No screenshot is an illustration or reconstructed scene.

## Before and after

| Subject | Before | After |
| --- | --- | --- |
| Persistence and surrounding context | [Before](../../validation/v10.2.4/before/persistence-context.png) | [After](../../validation/v10.2.4/after/persistence-context.png) |
| Climate Model | [Before](../../validation/v10.2.4/before/climate-model.png) | [After](../../validation/v10.2.4/after/climate-model.png) |
| Scenario | [Before](../../validation/v10.2.4/before/scenario.png) | [After](../../validation/v10.2.4/after/scenario.png) |
| Wetting α | [Before](../../validation/v10.2.4/before/wetting.png) | [After](../../validation/v10.2.4/after/wetting.png) |
| Drying β | [Before](../../validation/v10.2.4/before/drying.png) | [After](../../validation/v10.2.4/after/drying.png) |
| Temporal Sampling | [Before](../../validation/v10.2.4/before/temporal-sampling.png) | [After](../../validation/v10.2.4/after/temporal-sampling.png) |
| Wetness Threshold | [Before](../../validation/v10.2.4/before/wetness-threshold.png) | [After](../../validation/v10.2.4/after/wetness-threshold.png) |
| Monitoring classification | [Before](../../validation/v10.2.4/before/monitoring-classification.png) | [After](../../validation/v10.2.4/after/monitoring-classification.png) |
| Final six candidates | [Before](../../validation/v10.2.4/before/monitoring-final-candidates.png) | [After](../../validation/v10.2.4/after/monitoring-final-candidates.png) |
| Contextual explanations | [Before](../../validation/v10.2.4/before/contextual-explanations.png) | [After](../../validation/v10.2.4/after/contextual-explanations.png) |
| Desktop layout | [Before](../../validation/v10.2.4/before/desktop.png) | [After](../../validation/v10.2.4/after/desktop.png) |
| Narrow-screen layout | [Before](../../validation/v10.2.4/before/narrow-screen.png) | [After](../../validation/v10.2.4/after/narrow-screen.png) |

## Representative final views

![Independent Climate Model experiment](../../validation/v10.2.4/after/climate-model.png)

![Final six proposed monitoring locations](../../validation/v10.2.4/after/monitoring-final-candidates.png)

![Narrow-screen research view](../../validation/v10.2.4/after/narrow-screen.png)

## Actual browser recordings

| Recording | What it demonstrates |
| --- | --- |
| [Persistence annual playback](../../validation/v10.2.4/after/recordings/persistence-annual.webm) | The existing complete 2026–2046 annual sequence. |
| [Climate Model, local ending](../../validation/v10.2.4/after/recordings/climate-model-local-ending.webm) | The three original models, followed by a wait past completion without entering Scenario. |
| [Independent Parameters](../../validation/v10.2.4/after/recordings/independent-parameters.webm) | One-factor wetting and drying exploration using the actual response frames. |
| [Switching sources](../../validation/v10.2.4/after/recordings/switching-independent-sources.webm) | Explicit independent source selections and local progress. |
| [Monitoring decision formation](../../validation/v10.2.4/after/recordings/monitoring-decision-formation.webm) | The preserved evidence-to-six-candidates analytical sequence. |

Recordings use the actual Chrome controls, production scientific arrays and real playback timers. They do not blend synthetic scientific states. Precise durations, dimensions, hashes and per-frame acceptance results are in the [final native report](../../validation/v10.2.4/after/results.json).

## Detailed evidence

The final directory also contains help open/closed captures in all three modes, two additional camera orientations, selected-candidate evidence, delayed/stale request and real error/retry captures, and the desktop/narrow DPR1/2 layout matrix. Architecture-only isolation rasters support actual-pixel checks independently of DOM bounds.

The [native validation record](../../validation/v10.2.4/VALIDATION.txt), [source/media guard](../../validation/v10.2.4/source-guard.json) and [attempt history](../../validation/v10.2.4/ATTEMPTS.md) distinguish final acceptance from smoke or diagnostic runs.

The final main run contains 62 normal PNG captures, with two additional detail captures in `validation/v10.2.4/details/`. The before set contains 12 normal captures plus one architecture-isolation raster. Final recording durations in the table order are 11.64, 6.20, 8.32, 7.12 and 6.84 seconds.
