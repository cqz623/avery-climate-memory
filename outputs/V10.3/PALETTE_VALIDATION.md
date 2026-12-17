# V10.3 palette validation

Baseline: merged main `d49c139d61aba6e660a94a9035d3d10a8b92a08c`. Scope: display colors and metadata, without new scientific experiments.

## Registry fixtures

Run:

```sh
node --test tests/v103-palette.test.cjs
node tools/v103/palette-validation.cjs
```

The 17 registry tests pass. They check actual scalar minimum/midpoint/maximum, below/above-domain clipping and missing fixtures; exact white signed zero; separate structural/valid/missing/non-analytical states; preservation of original min/max/units; enhanced 0–50% and archived ±10 pp domains; unchanged vector/stat/zero-mask identities; immutable source categories; all seven original monitoring IDs and labels; display-only unchanged class 7; exact upper-class transitions; direction −1/0/1/2 remapping; categorical disagreement; archived paired-scenario span; the color-vision conversion of all defined stops; and explicit rejection of unsupported asymmetric signed domains instead of falsely labeling their midpoint as numerical zero.

The fixture missing value is not injected into a scientific map. Existing loaders continue to reject invalid scientific frames. The diagnostic configuration is copied so changing a test copy cannot change a source zero mask.

The reproducible [JSON report](../../validation/v10.3/palettes/palette-validation.json) contains matrices, exact stops, sampled channel values, stop L*, clipping/zero/missing fixtures and signed balance. The standalone [SVG swatch report](../../validation/v10.3/palettes/palette-vision-swatches.svg) shows normal/protanopia/deuteranopia/tritanopia/grayscale versions of every palette and distinct state colors. It is a fixture visual, not an original figure or a WebGL screenshot.

The [independent analytical color review](../../validation/v10.3/accessibility-colors.json) separately reproduces the stop lightness and unrounded 257-sample CVD ordering, and checks eight specified core text/background combinations. This is distinct from actual screenshot validation and does not certify every UI contrast combination or user perception.

Final chart-scope review also checks the shared stylesheet against the original selected-face annual/daily response classes and paired endpoint-history labels. Compatible response paths use `#00465D`, points use `#04DDF0`, and the endpoint comparison uses the additional labeled-series color `#007C88` at full opacity. The dark source colors have white-background contrast 10.324:1 and 4.954:1. Cyan points/fills remain low contrast against white (1.666:1), so this is not claimed as a pass for every graphical mark; dark paths, labels and exact values supplement them. Original applied-forcing series remain distinct blue/red/gold/green with unchanged input-specific labels. Chart values, axes, thresholds, cache precision and leap-year handling are unchanged. The passing [selected-face report](../../validation/v10.3/details/results.json) includes six supplemental screenshots and computed-style/data checks of these live charts, their matching endpoint labels, six cyan case bars and the original membership-state labels.

## Preserved numerical domains

The independent domain audit compares the baseline's pure scientific map resolver with the current live presentation adapter, discarding only explicitly permitted palette colors, appended display metadata and the signed legend's color-word substitution. It checks 402 actual cached-map cases, 11,846,136 values, including all 64 research-tour frames (1,885,952 face values), original face alignment, domains, units, numeric labels, zero masks, category remaps, statistics and candidate entities. No numerical disagreement was found in that audit. The audit artifact records its exact comparison scope and tolerances; it does not rely on a newly selected scientific answer.

Original scientific resolvers remain unchanged before `create()`. Browser integration applies the registry to their result rather than changing calculations or building a separate Node-only behavior. Previously archived figures, records, manifests and simulation arrays are not recolored or regenerated.

## Rendered checks and limitations

The frozen [final native report](../../validation/v10.3/after/results.json), completed 2026-12-17 at 20:53 UTC, passes 78 checks and contains 123 screenshots using installed Chrome 159.0.8154.107. Its ten palette views check 390 actual visible original-face probes: every vertex-color comparison passes, with a maximum channel error of 0.000007557451 on the 0–255 RGB scale. Of those probes, 318 same-location PNG pixels match the independent expected color within two RGB levels per channel. All ten views pass the live legend and pure-white scene/background checks. All 23 runtime source hashes in that report and the supplemental selected-face report were compared with the current files and matched.

| Actual screenshot view | Original domain | Palette family | Original-face probes | Matching PNG pixels |
| --- | --- | --- | ---: | ---: |
| [Annual response](../../validation/v10.3/after/palette-annual-response.png) | 0–100% | Cyan response | 39 | 30 |
| [Relative rank](../../validation/v10.3/after/palette-relative-rank.png) | 0–1 original area-weighted relative rank | Cyan response | 39 | 30 |
| [Annual signed change](../../validation/v10.3/after/palette-annual-signed-change.png) | −100–100 pp | Signed diverging | 39 | 30 |
| [Model spread](../../validation/v10.3/after/palette-model-spread.png) | 0–100 pp | Pink magnitude | 39 | 35 |
| [Model-direction classes](../../validation/v10.3/after/palette-direction-classes.png) | Display classes 0–3; original raw codes −1/0/1/2 | Categorical | 39 | 31 |
| [Scenario signed change](../../validation/v10.3/after/palette-scenario-signed-change.png) | −100–100 pp | Signed diverging | 39 | 35 |
| [Parameter range](../../validation/v10.3/after/palette-parameter-range.png) | 0–100 pp | Pink magnitude | 39 | 31 |
| [Upper-class transitions](../../validation/v10.3/after/palette-membership-transitions.png) | Original classes 0–3 | Categorical | 39 | 35 |
| [Archived scenario signed change](../../validation/v10.3/after/palette-archive-scenario-signed-change.png) | −5–5 pp | Signed diverging | 39 | 27 |
| [Monitoring purposes](../../validation/v10.3/after/palette-monitoring-categories.png) | Original categories 0–6 | Categorical | 39 | 34 |

The native browser harness in [v103-palettes.cjs](../../tests/v103-palettes.cjs) reads real scientific values and vertex attributes, independently calculates expected RGB values and compares the actual screenshot at the same location. It does not substitute values or introduce test geometry. The 72 probes outside the PNG tolerance are not counted as matching: this is an interior-pixel correspondence check, not complete every-pixel segmentation. Occlusion, antialiasing, sampling near boundaries and overlaid content can affect screenshot correspondence. The full report retains counts and real-face examples; separate actual-pixel layout checks verify the rendered architectural footprint at DPR 1 and 2. The palette screenshot checks themselves use DPR 1.

The same final run captures actual Chrome [protanopia](../../validation/v10.3/after/color-vision-protanopia.png), [deuteranopia](../../validation/v10.3/after/color-vision-deuteranopia.png), [tritanopia](../../validation/v10.3/after/color-vision-tritanopia.png) and [grayscale](../../validation/v10.3/after/color-vision-achromatopsia.png) diagnostic views. These browser-emulated screenshots supplement the matrix swatches; neither is a physical-device or participant test.

The final supplemental screenshots show the selected face's [annual response](../../validation/v10.3/details/selected-face-3359-annual-cyan.png), [daily history](../../validation/v10.3/details/selected-face-3359-daily-cyan.png), [paired endpoint histories](../../validation/v10.3/details/selected-face-3359-endpoint-cyan.png) and [original forcing colors](../../validation/v10.3/details/selected-face-3359-forcing-original-colors.png). For original face 3359, the actual 365-day Float32 history reports 0.3449286 on 2046-10-03 versus supplied Grasshopper 0.344929: difference −0.0000004, agreement when rounded to six decimal places. This checks the existing selected-face cache and path; it is not a new full-building scientific experiment or a claim of increased numerical precision.

The immutable top20 monitoring source contains 4,400 no-modeled-wetting faces and zero evidence-unavailable faces. Actual structural-zero pixels and the live categorical key can therefore be checked; an actual unavailable-face pixel cannot be tested without fabricating data. Category-6 color behavior is instead covered by the registry fixture and legend mapping. Min/max/out-of-domain fixtures similarly remain separate when real visible faces do not reach a scale endpoint.

The bundled renderer's original encoded-channel interpolation, `LinearEncoding`, unlit analytical material and tone-mapping behavior are preserved. Screenshot pixels are checked after transition completion and away from boundaries where feasible. Pale analytical zero, white signed zero and white background require the existing analytical outlines, selected-face values and state labels; color alone is insufficient.

Lightness checks do not prove uniform perception. The two sequential scales are strictly ordered before rounding in normal vision and the three matrix simulations; 8-bit preview rounding creates small local reversals up to 0.327 L*. Signed endpoints differ by 5.612 L*, so the proposed diverging palette is not perfectly balanced. Labels and exact values remain available, and no subtraction order, domain or original scientific result was modified for aesthetic balance. Categorical grayscale separability is limited; the existing names, codes and candidate numbers remain present.
