# V10.1 scientific preservation and display audit

The preservation baseline is merged V10.0 commit `4c2d418be4e1c9999d91ebd18de61ef77be2c95d`. The original spatial JSON, all 29,468 face IDs, embedded geometry/registration, six climate records, original moisture recurrence, normalization references, sealed 240-configuration experiment, monitoring rules, six reference candidates, figures and archived findings remain authoritative. V10.1 supporting annual replays and interaction descriptors are separate outputs; they do not rewrite V10.0.

The independent [preservation audit](../../validation/v10.1/preservation.json) passes against all **2,485** files in the actual merged-main source freeze (927,910,049 bytes): **2,480 byte-identical**, exactly five reviewed integration/documentation/test changes, and no unexpected changes or source-freeze mismatches. The five existing paths are `index.html`, `tools/publication/build.cjs`, `README.md`, `tests/publication-preservation.test.cjs` and `tests/v10-explorer-browser.cjs`. All pre-existing output trees are byte-identical. All six original inline scripts recover exactly after removing only the precisely delimited additive bridge(s) appropriate to each baseline. The retained native browser test preserves all **79 original assertion calls and their arguments/tolerances**, apart from scoping two existing primary-tab selectors to the primary tab bar. New waits and disclosure-opening actions accommodate the intentional progressive presentation; they do not relax scientific checks. Reproduce with `node tools/v101/audit-preservation.cjs`.

## Quantitative audit of the pale Persistence display

The existing analytical mesh already uses `THREE.MeshBasicMaterial` with vertex colors and `THREE.LinearEncoding`. Its response colors are **unlit**. The surrounding Avery geometry and details use lit beige `MeshStandardMaterial`; roof and trim that are not part of the analysis layer can therefore appear cream without carrying a persistence value. It would be incorrect to describe the original analytical colors as being multiplied by those lights.

The fixed absolute persistence legend is 0–100% of simulated days. The actual primary data use only approximately its lower half. The following descriptive quantiles use the original face areas and an ascending empirical area CDF, retaining exact zero. They are distinct from the frozen relative-ranking midrank method.

| Primary ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1 | Reference 2026–2035 | Future 2037–2046 |
|---|---:|---:|
| Area-weighted mean persistence | 22.079894% | 20.992724% |
| Area-weighted 25th percentile | 6.599124% | 6.434830% |
| Area-weighted median | 9.857612% | 9.173056% |
| Area-weighted 75th percentile | 37.951807% | 36.035049% |
| Area-weighted 90th percentile | 46.933187% | 44.277108% |
| Area-weighted 99th percentile | 49.561884% | 46.604600% |
| Maximum | 53.395400% | 50.191676% |
| Exactly zero-response area | 7.869892% | 7.869892% |

The old four-stop off-white/gray/blue palette therefore assigns pale colors to much of the visible lower-persistence façade. Stronger analytical colors can improve readability while retaining a fixed absolute 0–100% reference scale. An optional **fixed 0–50% contrast-enhanced display** must be labeled separately and must disclose clipped area: **0.546515% of reference area (263 faces)** and **0.006251% of future area (one face)** exceed 50%. Those are saturated display colors, not modified scientific values. Numerical selection and hover must continue to show the original values above the display maximum.

Exact zero in analyzed faces and non-analyzed neutral context are different concepts. Neither establishes field-verified physical dryness. The same fixed absolute scale must apply to both computed endpoints; signed differences retain a fixed symmetric diverging scale and percentage-point units. Interpolated comparison frames are visual blends only, not new simulated years.

`color-framing-audit.json` records exact distribution values, input hashes, color-pipeline source checks, expected original palette samples, original camera parameters and historical native pixel measurements.

## Framing audit and permitted presentation changes

The retained V10.0 native DPR2 screenshot at 1440×900 has a 1008×808 CSS viewer and a 2016×1616 drawing buffer. Actual scene pixels span approximately **52.23% of viewer width** and **51.14% of viewer height**, centered near (0.501, 0.560). This confirms an intentionally conservative camera fit, not a quarter-viewport rendering mismatch.

The original camera is a 32° perspective with a three-quarter direction near azimuth145° / elevation38°. Its bounding-sphere fit, 1.08 padding and timeline/inset reserve are conservative for the building's actual projected silhouette. V10.1 may tighten **Explore-only camera framing** toward 70–80% usable width, limited by available height, without moving vertices, changing model proportions, supplied face centers, original registration or face ownership. Orbit/pan/zoom and selected-face/camera preservation during map changes remain required.

Neutral unlit reference context and stronger Explore analytical palettes are presentation changes. Advanced Simulation restores the original materials and palettes and retains its existing camera-preservation behavior; its Reset View uses the original fitter. Its original scientific-map rendering remains independently verifiable. Archived V10.0 PNG/SVG figures are immutable evidence and must not be overwritten with the new presentation.

## Supporting data preservation

See [DATA_AVAILABILITY.md](DATA_AVAILABILITY.md) and [supporting-replay-validation.json](supporting-replay-validation.json). The new 21-year selected-face annual records use the exact original worker and reproduce existing endpoint/pooled arrays and all original building/year means exactly. 2036 is explicitly separate from both pooled windows. Alternative top10/20/30 classifications are reproduced by the unchanged original V10 classification implementation, including original areas, ties, zero groups, support gates, five flags and connected-region eligibility. The six reference candidates are not automatically relocated or removed under a preview.

The original Grasshopper comparisons and established tolerances remain the validation authority. Rendering contrast, interpolation, relative-rank views, threshold previews and interval summaries must not be presented as altered source results, physical moisture content, deterioration probability or field calibration.

## Actual V10.1 rendering and interaction verification

The independent native Chrome test `tests/v101-rendering.cjs` passes **26 checks** on the integrated site. At 1440×900 and DPR1, actual architecture pixels span **77.08% of viewer width** and **74.26% of viewer height**. DPR2 captures the full **2016×1616 native viewer image**, with **77.08% width / 74.32% height** and actual ink centroid approximately **(0.493, 0.436)**. Initial loading and explicit Reset View produce the same fit. The actual silhouette is centered in the usable region above the comparison dock, without boundary cropping. These are raster measurements, not an inference from projected box corners.

The test compares every one of the **29,468 actually drawn face values** in each of **22 map states** with its executed source arrays: true persistence endpoints, a clearly labeled 37% visual blend, relative ranks, percentage-point differences, fixed enhanced contrast, top10/top30 classifications and change display, all five source-specific uncertainty maps and membership views, and model direction agreement. Face selection and camera position survive these operations; repeated recoloring does not allocate additional geometry.

Actual visible analytical mesh colors match the quantitative palette in **257 native pixel samples across 17 scene captures**, within a three-level 8-bit channel allowance for raster sampling. All candidate source-attribute samples also match their palette calculation. Mesh-only ray candidates covered by original reference/detail surfaces are retained as unmatched diagnostics, not falsely reported as visible analytical pixels. The analytical material is unlit `MeshBasicMaterial`, tone mapping is disabled for the Explorer analysis layer, reference context is neutral unlit, output encoding remains Linear, GL viewport equals its full drawing buffer and scissor testing is off. DPR1 and DPR2 drawing buffers match their logical viewer dimensions.

Two early test-harness assumptions were corrected and retained under the new report's `attempts/`: geometric nearest-reference filtering could discard actual depth-biased analytical pixels, and selected transition text initially sat in a closed progressive-disclosure section. A further capture diagnostic replaced a CSS-sized CDP DPR2 surface with Playwright's actual device-pixel capture for fixed emulated viewports; the final test explicitly asserts physical screenshot dimensions. No scientific formula, original result, geometry, established scientific-reference tolerance or data array was changed for these test fixes. The final scene measurements hide DOM controls with `visibility` only, preserving layout and camera; ordinary full-interface screenshots are produced separately by the native workflow suite.

See `validation/v10.1/after/rendering-v101/results.json` and its source-index fingerprint for exact measurements, vector checks, native PNG hashes and per-pixel comparisons. Real Chrome settings page-zoom and the complete four demonstrations are independently covered by the workflow suite; the 26-check rendering suite above specifically establishes the DPR1/2 and map-value/color correspondence evidence.
