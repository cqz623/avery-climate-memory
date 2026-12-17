# V10.3 scientific palette registry

V10.3 changes live presentation colors. The original scientific records, archived figures, numeric arrays, min/max domains, units, clipping, category codes, tied ranks, zero masks, face ordering and exported evidence remain authoritative and unchanged.

The central implementation is [scientific-palettes.js](../../scientific-palettes.js). It loads before the application and exposes the same immutable registry in the browser and Node. Existing pure scientific map resolvers retain their original output. The browser applies `applyResult(result, {reference})` immediately before passing a map to the existing renderer and legend. This creates a presentation configuration without changing the vector, source vector, statistics or scientific zero-mask reference.

## Continuous scales

The five stops occupy normalized positions 0, 0.25, 0.5, 0.75 and 1. The renderer retains its original uniform RGB-channel interpolation, original fixed domain and original clipping. The proposed stops were retained exactly.

| Registry ID | Ordered stops | Scientific use |
| --- | --- | --- |
| `response-cyan` | `#E8FAFC`, `#A0EDF3`, `#04DDF0`, `#0097B0`, `#00465D` | Absolute persistence, individual experimental response, separately labeled relative rank and compatible climate-case support counts |
| `signed-cyan-white-magenta` | `#007C88`, `#04DDF0`, `#FFFFFF`, `#FEB3E2`, `#B52275` | Actual signed comparison minus its declared reference, preserving subtraction order |
| `magnitude-pink` | `#FDECF7`, `#FEB3E2`, `#EF77BD`, `#C3388A`, `#77134F` | Nonnegative model spread, parameter range, threshold range, temporal variability and paired-scenario span |

The current main research scales retain absolute persistence 0–100%, rank 0–1, signed change −100–100 percentage points and range 0–100 percentage points. Older detailed evidence retains its own domains: model SD 0–2 pp, scenario span 0–5 pp, parameter range 0–50 pp, temporal SD 0–5 pp, threshold range 0–50 pp; signed scenario/reference-endpoint contrasts ±5 pp and future-endpoint contrast ±10 pp. The existing optional enhanced absolute scale remains 0–50%, with its original clipping disclosure. These are distinct scientific quantities, not interchangeable uncertainty units.

All supported current signed domains are symmetric, so their original normalization places actual numerical zero at the exact white stop. The audit found no supported asymmetric signed domain. V10.3 does not replace scientific domains with symmetric data extents or fit them to each frame. The adapter explicitly rejects an unsupported asymmetric signed domain rather than silently rendering its midpoint as white zero; such a future quantity requires a declared nonuniform zero-centered display treatment while preserving its scientific domain.

An Uncertainty view displaying an individual response remains cyan; signed differences use the diverging palette; nonnegative magnitudes use pink; nominal classifications retain categorical palettes. The semantic adapter also recognizes the archived `scenarioSpanPP` magnitude, rather than treating it as response or signed change.

Current V10.1 archived-source controls show the signed `pairedScenarioFutureDifferencePP` scenario comparison. The older V10.0 nonnegative `scenarioSpanPP` remains an immutable manifest variant and registry fixture; V10.3 adds no new route to it and does not claim that current controls display it.

## Exact nominal mappings

| Original category ID | Original label | Live color |
| --- | --- | --- |
| 0 | No modeled wetting mechanism | `#C7C7C7` |
| 1 | Persistent Exposure Monitoring | `#00B9CC` |
| 2 | Model Validation Monitoring | `#E85AA6` |
| 3 | Exploratory Monitoring | `#D9AC4C` |
| 4 | Reference Monitoring | `#657481` |
| 5 | Intermediate evidence | `#B7B4C9` |
| 6 | Evidence unavailable | `#50565B` |

These IDs and labels retain their original rules and membership. Candidate 01/02 remain purpose 1, 03/04 purpose 2, 05 purpose 3 and 06 purpose 4, at the original face anchors. The classification-change view retains original display-only class 7 (“Unchanged from top20 · display only”), with neutral `#E5E5E5`; it does not create an eighth scientific category.

The same registry supplies the classification map, legend, purpose matrix, original-area bar, candidate markers, numbered labels, candidate list, selected-face purpose, classification sensitivity and detailed evidence. Original manifest objects and export colors remain unchanged. Eligible connected regions retain their original region order, eligibility and nominal seven-step tint rule; only the purpose base color changes. Ineligible regions use `#E2E2E2`.

| Existing categorical map | Codes / display treatment |
| --- | --- |
| Tested membership evidence | Stable `#DADADA`; changed `#E85AA6`; unavailable `#50565B` |
| Upper-class transition | Below in both `#DADADA`; enters `#E85AA6`; leaves `#007C88`; upper in both `#657481` |
| Model-direction agreement | Raw −1/0/1/2 retain original display remap 0/1/2/3: all decrease `#007C88`; all unchanged white; all increase `#B52275`; mixed `#D9AC4C` |
| Upper-class disagreement | Same `#DADADA`; differs `#E85AA6` |

Categorical entries use exact class colors; they are not interpolated as a continuous risk scale. The “Below upper class in both” label is explicitly mapped before the similar “Upper class in both” label, preventing the two categories from sharing an incorrect color.

## Compatible live chart coverage

The shared stylesheet also covers the original selected-face annual/daily response charts and their endpoint-history fallback, rather than leaving those compatible response series in the previous blue/cream styling. Their cached daily/annual data, paths, axes, thresholds, intervals and interaction handlers are unchanged.

| Existing live evidence | Presentation mapping |
| --- | --- |
| Annual response and selected-face daily history | Deep-teal `#00465D` path, cyan `#04DDF0` points; neutral reference/future bands; pink current-year/day marker with carbon edge |
| Actual wetness threshold and qualifying intervals | Carbon threshold line and cyan qualifying-interval fill; original threshold values, precise/cache-ambiguous classifications and ambiguity treatment retained |
| Fallback actual 2026/2046 daily-history pair | Reference `#00465D`; comparison `#007C88` at opacity 1; matching year labels; original full daily series and leap-year axis behavior |
| Future persistence case bars | Cyan response fill; existing climate-case labels and values |
| Selected-face membership fingerprint | Stable `#DADADA`, changed `#E85AA6`, unavailable `#50565B`; original state names and source buttons |
| Actual applied forcing terms | Original distinct blue/red/gold/green series and explicit wetting/total-drying/solar/VPD labels retained; these are input exponents, not response-index series |

The additional `--scientific-response-secondary` token is a labeled paired-response series color, not a sixth continuous response stop or a new domain. Membership CSS tokens use the existing categorical registry definitions. The one selected-face narrative color word changes from “Blue” to “Cyan”; its scientific content remains unchanged.

The final [selected-face validation](../../validation/v10.3/details/results.json) confirms these resolved line/point/band/threshold colors, matching paired-history labels, original forcing strokes, cyan case bars and membership-state labels. Six supplemental screenshots preserve the actual scientific values and chart paths. The selected face 3359 Float32 history gives 0.3449286 on 2046-10-03, a −0.0000004 difference from the supplied 0.344929 Grasshopper reference and the same value at six decimals.

## Zero, absence and architecture

Valid response zero is pale cyan `#E8FAFC`. Valid magnitude zero is pale pink `#FDECF7`. Exact signed zero is white. An already-applicable scientific structural-zero mask takes precedence and uses `#C7C7C7`; it means no modeled wetting mechanism, not field-verified dryness. V10.3 neither adds a structural mask to rank nor changes any existing mask's scope.

Evidence unavailable is dark grey `#50565B`; original missing-data rejection remains intact. The archived top20 classification contains zero category-6 faces: the unavailable color is checked with registry fixtures and the actual legend, without inventing missing analytical faces. Non-analytical architecture is `#F1F1F1`, details `#E4E4E4`, and contextual geometry `#F7F7F7` with `#D5D5D5` edges. These are display materials, not new analysis classes. Existing analytical edge treatment, face picking, labels and numeric evidence supplement pale/white analytical values.

The Explore ground and scene background are white. Advanced mode restores the saved original materials and background. No mesh, position, index, registration, face ID or context geometry is changed.

## Inspection and reproducibility

`getDisplayConfig(field)` supplies a copied diagnostic configuration and copied zero mask, bounded to the latest 32 fields. `AveryPaletteRendering.getSnapshot()` reports the actual background, renderer encoding/tone mapping and analytical material. These are read-only presentation diagnostics; they do not recalculate or export evidence.

The frozen final native run uses 23 verified runtime source hashes, passes 78 checks and captures 123 main screenshots plus six selected-face screenshots. Ten actual WebGL views include 390 original-face probes, all passing vertex-color checks, and 318 same-location PNG matches within two RGB levels per channel. The 72 probes outside that PNG tolerance remain disclosed in the detailed validation; no synthetic faces or scientific values were inserted to improve the count.

See [COLOR_SYSTEM.md](COLOR_SYSTEM.md) for rendering and color-vision processing, [PALETTE_VALIDATION.md](PALETTE_VALIDATION.md) for tests and limits, and [the swatch artifact](../../validation/v10.3/palettes/palette-vision-swatches.svg) for all scale families and state colors.
