# V10.3 — Architectural Research Instrument

V10.3 gives the existing research platform a shared architectural publication and instrument identity. It changes presentation and live scientific palettes while retaining the original research, geometry, numerical algorithms and interactions. The three supplied reference images guide hierarchy, compact controls and the final cyan/pink palette; they are not published as repository assets.

## Starting point

Development began from latest main `d49c139d61aba6e660a94a9035d3d10a8b92a08c`, the merged V10.2.5 PR [#23](https://github.com/cqz623/avery-climate-memory/pull/23). Main, merged status, remote branches, open PRs, source and the deployed page were checked before edits. No V10.3 branch existed, so this work uses `feature/v10-3-architectural-instrument`. The deployed index and three sampled runtime assets matched merged main; production was inspected read-only. See [PREREQUISITE.json](../../validation/v10.3/PREREQUISITE.json) and [deployed inspection](../../validation/v10.3/deployed/inspection.json).

## Implemented behavior

Explore now uses a white page and actual white renderer background, carbon typography, cyan active mode capsules and restrained pink parameter/timeline accents. The building remains the dominant view, with neutral secondary context and no geometry scaling or camera compensation. The right research panel emphasizes existing scientific quantities with mono numerals and separates their units, configuration, chart and editorial takeaway. Findings and Methodology share the same identity while preserving original text and archived figure pixels.

The rounded desktop playback dock is capped at 680×88 CSS pixels. Compact native controls retain the original Play/Pause, stepping, Restart, Speed, Loop, scrubbing, keyboard and reduced-motion behavior. The same local playback engines and supported frames are retained; there is no new cross-experiment tour. The existing contextual help definitions and lifecycle remain exact. Tablet source tabs, selectors and the legend are measured as real hit targets rather than merely checked for DOM presence.

Live scientific color comes from `AveryScientificPalettes`. Actual response and rank use the cyan sequential ramp; signed differences use cyan/white/magenta with white at numerical zero; nonnegative sensitivity/spread uses pink; monitoring purposes use seven unchanged nominal category IDs with their new approved colors. Map legends and charts use the appropriate scientific meaning, independently of the selected interface tab. An adjacent response chart remains cyan even when the map displays a summary difference or spread. Temporal spatial overlap remains neutral carbon, and mixed model-direction area remains categorical gold.

The registry is applied after the unchanged scientific resolvers. It copies display configuration rather than mutating manifests, arrays, statistics or exports. Numerical domains, units, clipping, sign order, masks, categories and face alignment remain unchanged. Advanced mode restores its original scene/context materials and retains the existing scientific display behavior. No backend, API key, new required build system, experiment campaign, field monitoring or calibration is introduced.

## Changed files and purpose

| Files | Purpose |
| --- | --- |
| `research-instrument.css` | Shared interface, typography, dock, legend, charts, tooltip, responsive and publication presentation |
| `scientific-palettes.js` | Central semantic live palette registry, display-only adapters, sampling and CSS tokens |
| `explorer-research.js`, `explorer-ui-v102.js`, `explorer-spatial.js` | Apply new live display configuration after unchanged scientific resolution; consistent category markers/list/legend colors |
| `explorer-research-panel.js`, `explorer-temporal.js` | Selected-history color-word correction, category display colors and numeric/unit wrappers preserving original complete text and scientific values |
| `explorer-playback.js` | Set one CSS timeline-progress property using the original requested frame index; engine unchanged |
| `explorer-context.js`, `tools/v101/explorer-bridge.js`, `tools/v102/explorer-bridge.js` | Neutral Explore materials/background, reversible Advanced appearance; existing sizing, camera and registration unchanged |
| `tools/v103/build-site.cjs`, `tools/publication/build.cjs` | Shared static asset injection through the existing optional generator |
| `index.html`, `findings.html`, `methodology.html` | Committed generated pages with shared asset/edition injections and reviewed embedded bridge copies |
| `tests/v103*.cjs`, `tools/v103/` | New palette, domain, preservation, accessibility and real-browser evidence tooling |
| `outputs/V10.3/`, `validation/v10.3/` | Reports, matched screenshots, real recordings, exact measurements and diagnostic logs |

No original data, archive, scientific figure or previous test file is changed. The static preservation audit enumerates all original files and permitted presentation boundaries rather than relying on this descriptive table.

## Validation and evidence

The [scientific preservation report](SCIENTIFIC_PRESERVATION.md) records all 5,615 baseline files, original geometry/registration, the six climate datasets, 29,468 face IDs, original areas, original classifications, 1,136 regions and six computational candidate anchors. The independent domain audit compares 402 maps and 11,846,136 exact original-face values, including all 64 protected complete playback frames. The supplied Grasshopper outputs remain within their unchanged six-decimal tolerance; no formula was adjusted to force agreement.

The final executed test counts, native Chrome measurements, publication checks, browser coverage and remaining limitations are consolidated in [VALIDATION.txt](VALIDATION.txt). [MEDIA.md](MEDIA.md) indexes actual matched before/after subjects and five browser recordings. [PALETTE_VALIDATION.md](PALETTE_VALIDATION.md) separates real WebGL pixels from diagnostic fixtures, including the unavailable class with no actual source faces.

## Limits and review

The moisture indicator remains dimensionless and physically uncalibrated. It is not measured material moisture, verified damage or a deterioration probability. Scenario/year and sensitivity qualifications remain in the original research content. Computational monitoring proposals still require field verification. Scientific color-vision previews and viewport/DPR emulation are diagnostics, not participant testing or display calibration. Font selection uses documented local fallbacks.

This branch is prepared for pull-request review only. It does not merge, deploy or alter the currently published GitHub Pages site.
