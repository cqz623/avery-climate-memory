# V10.1 — Interactive Evidence & Sensitivity Explorer

Review candidate based on merged PR #16, main `4c2d418be4e1c9999d91ebd18de61ef77be2c95d`. The prerequisite was checked against GitHub before development and again before submission. This branch does not merge or deploy itself.

The research question remains **Where should we monitor historic masonry under uncertain future climate conditions?** Selecting a location on the original building is the primary interaction. Explore, Research Findings, Methodology, the three primary maps and the existing Advanced Simulation remain.

## Implemented interactions

| Context | What changes visibly | Scientific scope |
|---|---|---|
| Persistence | Continuous reference/future slider; signed Difference; absolute persistence or relative rank; selected-face paired bars and numerical endpoints | Exact executed 2026–2035 and 2037–2046 pools. Intermediate positions are explicitly visual interpolation, never simulated years. Difference is future minus reference in percentage points. |
| Monitoring | Discrete top 10/20/30% boundary; changed-category map; actual area transitions; selected candidate stability strip | Reproduces the frozen classification procedure from existing experiment data. Upper-area boundaries are relative rules, not physical moisture limits. Six reference candidate locations and archived plan remain intact. |
| Uncertainty | One source at a time: model, scenario, parameters, time or threshold; source-specific map/legend; five separate membership indicators | Direction, spread and membership remain distinct. Different units/scopes are not normalized into a composite score. |
| Selected temporal evidence | Actual annual chart, year slider, daily history, date scrubber, above-threshold intervals and direct brush with inclusive window statistics | Primary ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1 / α0.15 β0.20 θ0.40. The separately executed 2036 bridge year is excluded from both pools. |
| Threshold evidence | θ0.30/0.40/0.50 line, intervals and supported annual statistics | Representative years 2026 and 2046 only. Other years retain θ0.40. Preview never recalculates or relabels the pooled map. |
| Mechanistic evidence | Synchronized applied wetting/drying inputs and separately disclosed raw climate fields | Actual original-model exponents and CMIP6 inputs, with distinct units. No unimplemented material physics or causal allocation. |

Every map change preserves the camera and selected original face. Local year/date/window state survives spatial changes. Selected-face requests clear obsolete evidence, show requested/completed states and disregard outdated replies. Cached histories and precomputed face arrays avoid rerunning the 240-configuration experiment during interaction.

The global **Return to Reference** action restores reference map controls, local defaults and the original plan. The local **Top20 reference** action restores only the classification rule. Archived Reference Results, Interactive Sensitivity Preview and Advanced Custom Simulation are labeled separately. Manual custom plans retain the original constraints and exports.

## Architectural rendering and presentation

Explore-only camera fitting uses the actual projected silhouette of the original displayed geometry, the original three-quarter direction and available interface clearance. It does not scale vertices or alter registration. Native-pixel measurements at 1440×900 report a building silhouette about **77.08% of viewer width and approximately 74.2–74.3% of viewer height**, compared with approximately 52.23% width in the V10.0 screenshot. Smaller tested layouts remain height/aspect constrained.

The original analytical mesh was already unlit. The pale appearance came from its fixed 0–100% palette/data distribution and lit beige roof/trim context. V10.1 uses stronger unlit analytical colors and neutral non-analytical context in Explore. The fixed absolute 0–100% scale remains available; optional enhanced 0–50% display reports actual clipped area. Gray no-wetting-mechanism faces are distinguished from non-analyzed context and are not claimed to be field-verified dry masonry. Advanced restores original materials and rendering behavior.

Selected-location information now begins with identity, purpose, support, a data-derived annotation, paired persistence bars and stability evidence. Five progressive disclosures retain the original detailed tables and methodology. The legacy actual 2026/2046 paired-history chart remains available on demand. Native keyboard controls, reduced-motion rules, desktop side-by-side layout and stacked narrow mobile layout remain supported.

## Data and implementation boundary

V10.0 did not retain full-face annual records for all intervening years. A separate, documented supporting replay executes 21 primary annual configurations through the unchanged original worker. It supplies actual individual-face annual metrics rather than interpolating missing data. All 105 archived building/year means, endpoint vectors and recomposed pooled vectors reproduce exactly. Annual metric arrays retain Float64 precision; daily display histories retain the original worker's Float32 precision.

The static browser loader verifies hashes, byte counts, provenance and original face alignment. It reuses V10 reference arrays, deduplicates requests and lazily loads 512-face annual chunks with an eight-chunk LRU. Daily results use a bounded 32-entry cache and the existing single worker. No backend, API key or new build dependency is required to host the website under the GitHub Pages repository subpath.

Production additions are `explorer-ui-v101.js`, `explorer-v101.css`, the spatial/temporal modules and styles, `explorer-forcing.js`, `v101-data.js`, and the additive V10.1 bridge/build tools. Existing `index.html` and the optional publication builder receive narrow integration changes. README and two test entry files document or accommodate the intentional disclosure hierarchy; scientific assertions and original tolerances are retained. All new supporting data are under `outputs/V10.1`; validation evidence is under `validation/v10.1`.

## Evidence and reproduction

Final local validation passes **389 Node checks** (344 retained plus45 new), **939 retained browser checks**,15 benchmark records,82 original pixel checks,49 responsive cases,33 Explorer checks and32 document checks. New native groups pass12 workflow,16 integrated temporal,9 standalone component and26 rendering checks. The27 original research maps reproduce byte-for-byte across96,390,000 compared pixels. Two original timeout attempts pass unchanged retries; their initial evidence remains visible. The original Grasshopper values remain within the unchanged six-decimal precision tolerance. See the validation file for exact numbers and boundaries.

- [Validation results](VALIDATION.txt), including before/after scientific and native-browser suites.
- [Scientific preservation and color audit](SCIENTIFIC_PRESERVATION.md).
- [Exact data availability, scope and precision](DATA_AVAILABILITY.md).
- [Interaction design and state boundaries](INTERACTION_DESIGN.md).
- [Measured performance](PERFORMANCE_REPORT.md).
- [Screenshots and four actual browser recordings](MEDIA.md).
- [Native pixel/vector rendering checks](../../validation/v10.1/after/rendering-v101/results.json).
- [Selected-face temporal integration checks](../../validation/v10.1/after/temporal/results.json).

Optional offline commands:

```sh
node tools/v101/build-data.cjs
node tools/publication/build.cjs
node tools/v101/audit-preservation.cjs
node tools/v101/validate.cjs after
```

The validation coordinator requires the existing browser-test dependencies, native Chrome, and a static server rooted at the repository's parent; the default test URL is `http://127.0.0.1:8781/avery-climate-memory/`. These are development tools, not hosting requirements. Additional V10.1 native interaction/rendering/temporal scripts and exact environment settings are recorded in the validation reports.

## Remaining scientific and test limitations

This is a simplified, dimensionless and physically uncalibrated moisture-memory indicator. It is not measured material moisture or a validated deterioration probability. Each climate experiment retains its own 2021–2031 normalization. Paired scenario realizations do not isolate emissions causality; individual years do not establish a long-term trend. Membership stability describes only the tested configurations. Proposed candidates still require field verification.

Daily display/window summaries describe actual Float32 samples. Near-threshold ambiguity is disclosed rather than silently replacing authoritative full-precision annual classifications; clipped spells are identified separately from whole-year wetting events. The local date scrubber updates selected-face evidence while the building map remains explicitly pooled/classification evidence. No alternative candidate optimizer or new physical model is introduced.

Native Chrome tests this review candidate locally under the Pages subpath, including actual page zoom and DPR transitions. The cached WebKit runtime was attempted but crashed with Bus error10 before any page started; zero assertions ran. Safari.app and physical MacBook screen behavior were not tested. Final public deployment remains a separate review step. Matched timings describe this local machine and exclude WAN delivery, worker/GPU/external memory where the browser does not report it, and physical screen-photon latency.
