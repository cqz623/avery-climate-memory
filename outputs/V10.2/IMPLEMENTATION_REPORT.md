# V10.2 — Animated Research & Uncertainty Explorer

Review candidate developed on `feature/v10-2-animated-research` from latest main `a47bd0fb72cf98d0dae996b74c38b7e42341472d`. PR17 was verified merged before development, and 30 deployed assets matched that baseline. This branch does not automatically merge or deploy.

The three existing directions now answer the research through actual playback. Selecting a location remains available as a secondary investigation. Advanced Simulation, Research Findings, Methodology and the detailed V10.1 evidence system retain their existing functionality.

## Implemented playback

| Direction | What the user can play | Actual scientific coverage |
|---|---|---|
| Persistence |Annual Evolution, Absolute/Relative Rank/Change, with synchronized actual annual chart |21 actual primary years2026–2046. Change is current annual persistence minus2026;2036 is real but outside both pooled windows. |
| Long-term comparison |Two computed pooled endpoints, absolute/rank and one signed difference; direct Visual Crossfade action |Original 2026–2035 and 2037–2046 pools. Retained manual blends are explicitly visual-only, not intermediate years. |
| Climate Model |Three actual model responses; separate spread, pooled-change direction and membership summaries |Both SSPs and both pooled periods; own-experiment normalization preserved. |
| Scenario |Two actual scenario responses and signed/membership comparison |Each of three models and both periods; SSP5-8.5 minus SSP2-4.5, without emissions-causality claims. |
| Parameters |Three wetting-only or drying-only steps; actual nine-cell matrix/range |Primary 2026/2046 only. The other coefficient remains fixed in one-factor views. |
| Time |21 annual sampling frames, with matching-pool difference/membership and actual Jaccard chart |20 compatible pool comparisons;2036 shows the actual annual response with unavailable comparator. |
| Threshold |Three actual θ steps, response/membership/range and exact chart/counts |Primary 2026/2046 only; changing θ classifies the same modeled history. |
| Monitoring |Five documented decision stages; alternative three-boundary sensitivity |Original support → instability → classification → connected regions → all six reference candidates together. |

The complete uncertainty tour contains39 presentation events:4 model,3 scenario,8 parameter,21 time and 3 threshold events. Individual sliders remain independently operable. Manual source/slider/matrix exploration exits the tour; resume and restart are explicit. The data inventory contains57 response descriptors backed by 53 unique response arrays and 26 derived comparison descriptors. Repeated reference restoration and visualization variants are not additional scientific simulations.

## Interaction and presentation

One player provides Play/Pause, Previous/Next, timeline, frame label, speed0.5×/1×/2×, loop and restart. A direction plays once on first entry and stops at its final frame. Reduced motion starts paused. Numerical colors may transition briefly with a visible visual-only label; categorical stages are discrete. Static one-frame summaries disable meaningless playback operations.

Requested, committed and fully rendered frame identities remain distinct. Upcoming frames preload, obsolete replies cannot overwrite current evidence, and hidden pages suspend playback clocks. Advanced entry cancels pending frame loads/transitions and preserves custom-workspace behavior. Face selection, camera orientation, local evidence and ordinary display changes do not restart the research cycle. Explicit mode/source changes bring the corresponding sidebar overview into view; automatic frames respect the reader's scroll position.

The same single viewer and independently scrolling sidebar remain, approximately 72/28 on suitable desktop widths. Header, canvas and player use stable layout rows. The building is centered above the directly adjacent player. Actual raster checks, not only projected bounds, establish its framing and the full high-DPI drawing buffer. Explore's azimuth145°/elevation24° fit is a presentation change; original geometry, registration and Advanced fitter remain. Explicit Reset clears pending OrbitControls inertia before applying the fit and restores the original damping setting.

The sidebar now begins with the active question, actual frame/configuration, relevant chart and findings. It has meaningful content without a face selection. Source-specific limitations accompany the results. A selected face adds its exact active-map value, nominal region/category identity and available actual annual qualifying days; the preserved detailed daily/brush/mechanistic/plan evidence is secondary and retains its own configuration. Archived views retain the original visible clipping disclosure and documented scientific scope; they do not inherit a fictitious single-model label.

## Actual rendered acceptance

Native Chrome 159 screenshots measure the real building silhouette, not only DOM or projected bounds:

| CSS window / DPR | Building width / canvas | Building height / canvas | Layout |
|---|---:|---:|---|
|1440×900 / 1 and 2|72.23%|91.79%|Two columns; independently scrolling sidebar|
|1280×800 / 2|66.81%|90.93%|Height-limited fit, no crop|
|768×900 / 1|81.62%|47.93%|Two columns, 300px sidebar|
|390×844 / 2|81.79%|59.63%|Intentional narrow-screen stack|

Actual Chrome Settings zoom100/125/150/200% passed native-pixel, full-buffer and scientific-preservation assertions. At200%, the fixed outer window becomes720 CSS pixels wide and intentionally uses the below768px mobile layout. No physical MacBook screen handoff is implied. Reset after actual orbit/pan/wheel input returns exactly to the canonical camera (maximum delta0).

## Reuse and supporting computation

V10.1 supplies all 21 primary annual vectors; V10.0 supplies12 pooled responses and four nonbaseline threshold responses. Sixteen exact supporting parameter calls supply the eight nonbaseline cells missing at each representative year. All 67 reproduction comparisons have maximum discrepancy0. Original 240-configuration results and all V10.1 supporting outputs remain unchanged.

The new frame format uses exact Float64 response/rank arrays, integer counts/membership, lossless gzip with compressed/uncompressed hashes and a verified raw fallback. All 53 compressed response assets total3,091,004 bytes; raw fallbacks total28,967,208 bytes. They load lazily with bounded caches and original face order. No engine reruns per playback frame, backend, API key, external database or new hosting service is required.

## Changed files

Only four existing tracked files change: `index.html` adds the presentation bridge/assets; `tools/publication/build.cjs` reproduces the additive presentation; `tests/publication-preservation.test.cjs` removes the third separately audited adapter before the same original-script comparisons; `README.md` documents the workflow. Original V10.1 runtime/data files remain unchanged.

| New paths | Purpose |
|---|---|
|`explorer-ui-v102.js`, `explorer-research.js`, `explorer-v102.css`|Integration, three research directions, sequence composition and responsive presentation|
|`explorer-playback.js/.css`|One reusable stale-safe player|
|`explorer-research-panel.js/.css`|Actual-data charts, findings, source scope and secondary selected-face values|
|`v102-data.js`, `tools/v102/`|Verified frame loading, bounded caches, scoped reproduction, build and audit tools|
|`tests/v102-*.cjs`|Pure, component, actual-pixel, interaction, playback and actual-zoom regression tests|
|`outputs/V10.2/`, `validation/v10.2/`|Separate supporting arrays/manifests, reports and before/after browser evidence|

## Review files

- [Animation and lifecycle design](ANIMATION_DESIGN.md).
- [Five experiments, exact settings and limitations](UNCERTAINTY_EXPERIMENTS.md).
- [Research panel design and actual findings](RESEARCH_PANEL_CONTENT.md).
- [Data availability](DATA_AVAILABILITY.md) and [provenance](DATA_PROVENANCE.md).
- [Scientific preservation](SCIENTIFIC_PRESERVATION.md) and [source parity results](scientific-frame-validation.json).
- [Frame manifest](animation-frame-manifest.json), [configuration manifest](experimental-configurations.json) and [panel source references](research-panel-sources.json).
- [Validation](VALIDATION.txt), [performance](PERFORMANCE_REPORT.md) and [actual screenshots/recordings](MEDIA.md).

## Conditional features and limitations

The five other model/scenario cases span 105 annual slots. Ten endpoint arrays are retained; 95 intermediate-year full-face configurations are missing. Optional annual multi-model spread and scenario-difference sequences are omitted, with no optional replays performed; complete mandatory pooled experiments remain available. Full-building daily playback is not duplicated in Explore; original Advanced daily playback and local daily histories remain available.

The response proxy remains dimensionless, physically uncalibrated and not a validated deterioration probability. Own-experiment normalization, interannual variability and representative-year sensitivity scope limit interpretation. Stable membership does not prove prediction accuracy, physical dryness or safe installation. All six candidates require field verification. Manual custom-marker edits pause playback; the scientific diagram/list remain the archived reference while the editable overlay and exports carry the existing Custom label and live count. The independent review retains a nonblocking wording note for this distinction.

The complete original V10.1 suite passed before development. Final after-run evidence, matched performance, browser limitations and any recovered attempts are reported in the linked validation files. No physical MacBook screen handoff or final public deployment is implied by local automated checks.
