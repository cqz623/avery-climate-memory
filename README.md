# Avery Hall Climate Memory

**Climate-driven modeling of masonry moisture response and conservation priorities**

An academic computational research project by **Qizhen Chen at Columbia GSAPP**.

[Explore monitoring evidence](https://cqz623.github.io/avery-climate-memory/) · [Methodology](https://cqz623.github.io/avery-climate-memory/methodology.html) · [Research Findings](https://cqz623.github.io/avery-climate-memory/findings.html)

The platform investigates how climate exposure, annual and seasonal solar transfer, and response assumptions affect a simplified modeled moisture-memory index on Avery Hall. It connects supplied spatial environmental calculations with daily simulation, future-climate comparisons, sensitivity and uncertainty analysis, and computational monitoring recommendations. The index is dimensionless and physically uncalibrated.

V10.2 is an animated research extension developed from merged PR #17 (`a47bd0fb72cf98d0dae996b74c38b7e42341472d`). It is a review candidate; merge and deployment remain separate review steps. Original scientific records, V10.0 experiments, V10.1 supporting results and the full Advanced Simulation remain preserved.

## V10.2 — play the research

Choose one of the existing research directions and play its actual evidence:

- **Persistence:** 21 actual annual frames, 2026–2046, with absolute persistence, original area-weighted relative rank and signed change from2026. The separate long-term comparison retains the two actual pooled periods and explicitly visual-only crossfade.
- **Uncertainty:** one complete39-step tour through three climate models, two scenario realizations, wetting/drying coefficients, annual sampling and three wet-day thresholds. Each source also has its own discrete experiment slider. Response maps, differences, ranges, direction agreement and membership changes retain separate meanings and units.
- **Monitoring:** five documented stages explain persistence support, membership instability, classification, original connected regions and the six archived candidate locations. Top10/20/30 classification previews preserve the reference plan.

One reusable player provides pause, stepping, scrubbing, restart, speed and loop. A direction automatically plays once on first entry; reduced-motion preference starts paused. Research overviews and actual charts respond without requiring a face selection. Selecting a location opens secondary exact local values and the preserved V10.1 daily/brush/mechanistic evidence. Advanced Simulation, Research Findings and Methodology retain their existing functionality.

The53 unique response arrays reuse all21 V10.1 primary years,12 retained pooled arrays and four retained threshold arrays, plus16 exact supporting replays for previously unretained parameter cells. No broad new experiment campaign is introduced. All data use original face order and precision; gzip is lossless and a verified raw fallback is included. Playback never reruns the simulation engine per frame.2036 remains outside both original pools.

[Implementation](outputs/V10.2/IMPLEMENTATION_REPORT.md) · [animation design](outputs/V10.2/ANIMATION_DESIGN.md) · [uncertainty experiments](outputs/V10.2/UNCERTAINTY_EXPERIMENTS.md) · [research panels](outputs/V10.2/RESEARCH_PANEL_CONTENT.md) · [data/provenance](outputs/V10.2/DATA_PROVENANCE.md) · [scientific preservation](outputs/V10.2/SCIENTIFIC_PRESERVATION.md) · [validation](outputs/V10.2/VALIDATION.txt) · [performance](outputs/V10.2/PERFORMANCE_REPORT.md) · [actual media](outputs/V10.2/MEDIA.md).

Optional data reproduction: `node tools/v102/build-data.cjs`. Existing exact supporting caches avoid repeating the16 required calls. `node tools/publication/build.cjs` reproduces the static presentation; hosting requires no build tool, backend, API key or database.

## V10.1 — retained selected-location evidence

The preserved detailed evidence system starts from an original building face. Its contextual controls answer one question at a time:

- **Persistence:** compare actual pooled reference/future endpoints, inspect their signed percentage-point difference, or compare original area ranks. Intermediate slider positions are explicitly visual interpolation, not simulated years. The fixed absolute scale remains available alongside a labeled enhanced display with its actual clipped-area percentage.
- **Monitoring:** use the actual top10/20/30 classification results, inspect genuine area-weighted transitions and candidate stability, then return to the exact top20 reference map and six original points. Previewing a rule does not relocate candidates or overwrite their plan.
- **Uncertainty:** inspect model, paired-scenario, parameter, temporal and threshold evidence separately. Membership indicators are categorical tested outcomes, not normalized uncertainty scores.
- **Selected temporal evidence:** explore actual annual statistics, retrieve original-engine daily histories, scrub dates and brush inclusive intervals. Applied wetting/drying exponents and raw climate inputs remain distinct from the response index and from physical field measurements.

The full-face annual sequence was not stored by V10.0. A separate supporting replay of the same primary configuration supplies 2026–2046 annual records. The separately executed2036 bridge year is excluded from both original pooled windows. Wetness-threshold previews retain the archived2026/2046 scope; other years use referenceθ0.40. Daily/window calculations retain explicit Float32-cache ambiguity guards, while annual statistics use the original worker's full-precision classifications. The building map stays pooled/classification evidence while selected-face dates and windows change.

The existing viewer now fits the architecture more closely without scaling geometry. Analytical faces remain unlit; revised display palettes and neutral contextual surfaces are presentation changes. Advanced Simulation and every original scientific dataset, V10 result, figure and archived finding remain available. No fourth primary map, new response equation, composite risk score, backend or required build system is introduced.

[V10.1 implementation](outputs/V10.1/IMPLEMENTATION_REPORT.md) · [interaction design](outputs/V10.1/INTERACTION_DESIGN.md) · [scientific preservation](outputs/V10.1/SCIENTIFIC_PRESERVATION.md) · [data availability](outputs/V10.1/DATA_AVAILABILITY.md) · [validation](outputs/V10.1/VALIDATION.txt) · [performance](outputs/V10.1/PERFORMANCE_REPORT.md).

Optional supporting-data reproduction: `node tools/v101/build-data.cjs` writes only V10.1 outputs using the unchanged original engine. `node tools/publication/build.cjs` reproduces the current static presentation. Use an isolated checkout for historical V10 experiment replays; the reviewed V10.0 bundle is preserved.

## Website structure

The existing building viewer remains the direct entry page. Default Monitoring playback answers **Where should we monitor?** through the documented evidence-to-candidate stages. Choose a direction and play, then optionally click a building face or candidate for spatial, temporal, mechanistic, uncertainty and decision evidence. No uploads or parameter entry are required.

| Section | Purpose | Direct chapters / resources |
|---|---|---|
| [Explore](https://cqz623.github.io/avery-climate-memory/) | Three shared-camera maps: Persistence, Uncertainty and Monitoring (default). | Point selection, original face IDs, actual local histories and a constrained editable/exportable candidate plan. |
| [Advanced Simulation](https://cqz623.github.io/avery-climate-memory/index.html?workspace=advanced) | Full original simulation controls, daily playback, comparisons, sensitivity, monitoring strategies and optional data inputs. | Custom exploratory settings remain separate from archived reference results; Return to reference restores bundled inputs. |
| [Methodology](https://cqz623.github.io/avery-climate-memory/methodology.html) | Read all thirteen scientific-method chapters. | [Geometry](https://cqz623.github.io/avery-climate-memory/methodology.html#geometry), [climate-memory recurrence](https://cqz623.github.io/avery-climate-memory/methodology.html#climate-memory), [normalization](https://cqz623.github.io/avery-climate-memory/methodology.html#normalization), [monitoring](https://cqz623.github.io/avery-climate-memory/methodology.html#monitoring), [limitations](https://cqz623.github.io/avery-climate-memory/methodology.html#limitations). |
| [Research Findings](https://cqz623.github.io/avery-climate-memory/findings.html) | Review V10 robustness findings and eight new figures; expand the dated archive for the unchanged E1–E6 experiments and 44 original figures. | [E1](https://cqz623.github.io/avery-climate-memory/findings.html#E1), [E2](https://cqz623.github.io/avery-climate-memory/findings.html#E2), [E3](https://cqz623.github.io/avery-climate-memory/findings.html#E3), [E4](https://cqz623.github.io/avery-climate-memory/findings.html#E4), [E5](https://cqz623.github.io/avery-climate-memory/findings.html#E5), [E6](https://cqz623.github.io/avery-climate-memory/findings.html#E6), [downloads](https://cqz623.github.io/avery-climate-memory/findings.html#downloads). |

Existing experiment configuration links open the original simulator. Published configurations and subsequent exploratory edits are distinguished; editing controls does not overwrite the sealed experiment definitions or recompute imported fixed monitoring-priority results.

## Research objectives and workflow

The scientific narrative is:

**Research Question → Environmental Exposure → Climate Memory Simulation → Spatial and Temporal Response → Sensitivity and Uncertainty → Monitoring and Conservation Implications.**

The project-reported implementation lineage is Rhino / Grasshopper spatial analysis → original Python climate-memory research → supplied spatial JSON and climate exports → preserved JavaScript simulation workers → temporal/spatial comparisons → sensitivity analysis and computational monitoring recommendations. The browser consumes fixed spatial WDR and solar-transfer fields; it does not rerun the full Grasshopper environmental analysis. Missing original GH/Python documents remain explicit provenance gaps.

The existing simulation includes:

- Original analysis-face registration and contextual geometry, with stable original face IDs and supplied face areas.
- Daily Annual V1 and Seasonal V2.1 response simulations, preceding-year warm-up, leap-year-aware playback, date scrubbing and selected-face annual histories.
- Temporal, emissions-scenario and multi-year model-ensemble comparisons under explicit fixed reference normalization.
- Existing wetting/drying/threshold sensitivity experiments, dynamic monitoring-priority composition and four computational site-selection strategies.
- Optional actual-date NASA POWER historical forcing, explicit frozen reference profiles and initialization diagnostics.

## V10.0 executed results

Two independent executions each completed 240 unique annual configurations. The raw ensemble is byte-identical, and 348 comparisons against archived E1/E4 outputs reproduce 9,966,948 values exactly. All previously supplied Grasshopper references remain within the original rounded numerical precision. See [scientific audit](outputs/V10.0/SCIENTIFIC_AUDIT.md), [research findings](outputs/V10.0/RESEARCH_FINDINGS.md) and [validation](outputs/V10.0/VALIDATION.txt).

V10 persistence pools qualifying simulated days within 2026–2035 and 2037–2046 (3652 days each). In ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1 at α0.15 β0.20 θ0.40, original-area-weighted persistence changes 22.079894% → 20.992724% (−1.087170 pp). MRI-ESM2-0 / SSP5-8.5 increases; the other five combinations decrease. Each climate experiment retains its own fixed 2021–2031 normalization. These are finite modeled outcomes, not isolated emissions effects or physical moisture changes.

The primary area-weighted upper 20% classification, tested at 10% and 30%, produces 1136 connected regions and six candidate points. Persistent Exposure / Model Validation / Exploratory / Reference purposes cover 18.850302% / 1.000077% / 1.285217% / 70.724779% of original analyzed area. Structural/no modeled wetting and intermediate categories are retained. “Reference” means outside the high class, not physically dry. Model, scenario, parameter, temporal and threshold membership changes remain separate. Classification stability is not prediction accuracy or agreement on change direction.

[Exact experiment configurations](outputs/V10.0/experiment-configurations.json) · [classification rules](outputs/V10.0/classification-rules.json) · [methods and selection rules](outputs/V10.0/CLASSIFICATION_METHODOLOGY.md) · [summary](outputs/V10.0/experiment-summary.json) · [face persistence CSV](outputs/V10.0/face-level-persistence.csv) · [face uncertainty CSV](outputs/V10.0/face-level-uncertainty.csv) · [regions CSV](outputs/V10.0/monitoring-regions.csv) · [plan JSON](outputs/V10.0/monitoring-plan.json) · [plan CSV](outputs/V10.0/monitoring-plan.csv) · [empty future-observation template](outputs/V10.0/empty-field-observation-template.csv).

Candidate face IDs are 14474,14907, 23094, 14936, 22904 and 20119. They remain `fieldVerified:false`. Selection uses categorical purpose quotas, connected regions, original orientation/height coverage and source-coordinate spacing; it does not infer physical access or installation feasibility. Manual changes export as custom plans and leave the reference bundle unchanged.

## Archived V9.2 computational findings

These statements reproduce the existing [V9.2 findings registry](research/findings-data.json). The rows answer different questions and use different metrics and aggregations; they are not a common effect-size scale. The complete contexts, settings, source pointers and tables remain in the [research report](research/report.txt).

| Experiment | Verified V9.2 result and registry ID |
|---|---|
| E1 — Climate response | In ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1, the area-weighted mean index is 0.252015 in 2026–2035 and 0.240084 in 2037–2046. The matched individual-year contrast is a separate comparison. `E1-mean`, `E1-persistence`. |
| E2 — Model agreement | With scenarios kept separate, three-model mean persistence changes are −1.832876 pp under SSP2-4.5 and −0.634013 pp under SSP5-8.5. Directional agreement is descriptive, not probability. `E2-ensemble`, `E2-agreement`. |
| E3 — Formulation | Future-period Seasonal-minus-Annual persistence differences span −0.274901 to −0.206298 pp across the registered model/scenario pairs. Neither representation is established as physically more accurate. `E3-transfer-range`. |
| E4 — Parameter assumptions | Across the existing sensitivity configurations, the lowest baseline-versus-factorial highest-area Jaccard is 0.974960 for mean-index ranking and 0.717402 for persistence ranking. `E4-rank-robustness`. |
| E5 — Historical forcing | The forcing-selected maximum-rain day is 2024-03-23, with 72.86 mm in the gridded input. The primary modeled building mean changes from 0.166147 beforehand to 0.664486 on that day. This is not an observed masonry wetting event. `E5-max-rain`. |
| E6 — Monitoring trade-offs | At the preregistered primary six-site budget, A/B/C/D original-area mean nearest-site distances are 53.648708 / 29.927371 / 33.640212 / 31.858989 ft. These are spatial-proximity descriptors, not measurement footprints. `E6-nearest-distance`. |

The E4 area-weighted mean of face-level sensitivity ranges is a different aggregation from an E1 building-level period-change statistic. It must not be presented as a directly comparable climate-change effect size or a measurement-based uncertainty interval. The chosen parameter ranges are computational assumptions.

Building-wide means do not replace the original spatial maps, orientation summaries or localized face histories. Conclusions are separated into **A: direct computations**, **B: interpretation within model assumptions**, and **C: conditional implications for conservation**. Any monitoring proposal requires future independent material, access, heritage, installation and measurement-design review.

## Methodology and data provenance

- [Formula registry](methodology/formulas.json), [parameters and units](methodology/parameters.json), [data-source registry](methodology/data-sources.json), [verified references](methodology/references.json), and [pinned implementation map](methodology/implementation-map.json).
- The original six CMIP6 records represent three models and two scenarios. Each retains its own fixed reference statistics; cross-experiment differences are normalized index comparisons, not absolute material-moisture differences.
- NASA POWER historical forcing combines gridded reanalysis meteorology and satellite-derived or modeled solar radiation. It is not direct on-site Avery Hall weather or moisture measurement.
- [Seven unresolved provenance issues](methodology/unresolved-sources.json) and the [original-source audit](methodology/source-audit.txt) remain available. V9.3 does not invent missing GH/Python evidence or resolve these gaps without original sources.
- The original imported six-experiment monitoring-priority field remains fixed and distinct from dynamic simulations and V7 research priorities.

## Downloads

[Resource catalog with exact file sizes and hashes](publication/resources.json) · [Final scientific-resource inventory](publication/project-inventory.json)

| Resource | File |
|---|---|
| Methodology document and preserved traceability package | [TXT](methodology/methodology.txt) · [ZIP](methodology/avery-v9.1-traceability.zip) |
| Research findings and reproducibility package | [Report TXT](research/report.txt) · [Core ZIP — approximately 37.44 MiB](research/avery-v9.2-research.zip) |
| Protocol and reproducible settings | [Sealed matrix](research/experiment-matrix.json) · [E1–E4 configurations](research/config/legacy-experiments.json) · [E5–E6 configurations](research/config/events-monitoring-experiments.json) |
| Quantitative results | [JSON summaries](research/results/legacy/summary.json) · [Canonical face CSV](research/results/legacy/E1-ACCESS-CM2-ssp585-seasonal-faces.csv) · [Artifact manifest](research/artifact-manifest.json) |
| Complete scientific figures | [17 plot records](research/figures/chart-manifest.json) · [27 map records](research/figures/maps/publication-manifest.json), preserving all 44 SVG/PNG pairs |
| Reproduction and verification | [Reproduction instructions](research/reproduction.txt) · [V9.1 validation](validation/v9.1/VALIDATION.txt) · [V9.2 validation](validation/v9.2/VALIDATION.txt) · [V9.3 validation](validation/v9.3/VALIDATION.txt) |
| Publication preparation | [Release summary](publication/V9.3-release-notes.txt) · [Readiness report](publication/publication-readiness.txt) · [Privacy/licensing audit](publication/privacy-and-licensing-audit.json) |

Forty-six lossless full-face result bundles remain separately linked through the resource catalog and artifact manifest. The core research archive does not duplicate these bundles or the original large geometry/climate assets.

## Reproduction and static hosting

The website is static and compatible with the GitHub Pages repository subpath. It needs no backend, API key, mandatory math service or build step. Serve the checkout from its parent directory for local inspection:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory ..
```

Then open `http://127.0.0.1:8765/avery-climate-memory/` when the checkout directory is named `avery-climate-memory`.

The preserved [V9.2 instructions](research/reproduction.txt) describe optional scientific batch execution, table exports, figure generation and map capture. They identify the executed Node/Python/plotting/browser-helper versions. Those tools are needed only to reproduce prior research outputs, not to use the published platform. Those historical outputs remain unchanged. V10 adds the separately sealed robustness experiment described above.

Optional V10 reproduction tools (Node and Python dependencies are for research reproduction only):

```sh
node tools/v10/experiment.cjs --run
node tools/v10/build-results.cjs
python3 tools/v10/figures.py
node tools/publication/build.cjs
node --test tests/*.test.cjs
```

Read the protocol before rerunning the experiment: it records initialization, full-precision annual aggregation, Float32 daily-cache ambiguity guards, exact source hashes, reduced sensitivity coverage and limitations. Run fresh repetitions in separate isolated snapshot checkouts; `--run` writes the executed reference artifacts and should not overwrite a reviewed output bundle. Do not use `--resume` for an independent repetition. The original reference artifact is sealed by [reproducibility.json](outputs/V10.0/reproducibility.json). Statistical figures retain exact plotted data in [statistical-manifest.json](outputs/V10.0/figures/statistical-manifest.json). Spatial figures use the actual original viewer and retain capture measurements. No backend or build system is required to visit the committed static site.

The optional presentation builder reads the preserved archives and V10 executed summary; it writes only the three pages and the existing two presentation-binding JSON files. The exact V10 bridge addon is tested separately, then removed for byte-for-byte comparison of all six original inline blocks. Historical generators should be run in isolated snapshot checkouts so they do not overwrite the current presentation. The dated V9.3 audit hashes are still checked against their historical snapshot; the V10 validation separately audits current changes.

## Scientific and publication limits

The index is dimensionless, physically uncalibrated and based on a simplified wetting/drying response. It is not absolute masonry moisture content, a validated deterioration probability, measured building vulnerability or independently verified physical prediction. Daily resolution, fixed spatial transfers, climate-data scale, reference choices, parameter assumptions and initialization all limit interpretation. No field measurements, physical calibration or independent physical validation were performed in this platform.

Computational monitoring strategies are research recommendations rather than field-verified installation plans. Physical observation or calibration may be considered only as separate potential research extensions; corresponding modules, virtual sensing, synthetic-observation experiments and parameter inversion are not implemented.

Historical validation evidence is preserved. Some records and archived packages retain local environment/browser-cache paths used during their original execution; the [audit](publication/privacy-and-licensing-audit.json) identifies their scope without reproducing private path strings in the new presentation. New primary publication pages and documentation are screened separately. No credentials are intentionally published, and pattern screening is not a proof that every possible secret has been excluded.

No new open-source license, data-redistribution permission or institutional endorsement is asserted. Existing third-party/source notices and metadata remain unchanged. No release or GitHub Pages setting is changed automatically. See the final candidate's readiness report for the tested scope, environmental browser limitations and remaining review/deployment conditions.
