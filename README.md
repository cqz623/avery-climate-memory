# Avery Hall Climate Memory

**Climate-driven modeling of masonry moisture response and conservation priorities**

An academic computational research project by **Qizhen Chen at Columbia GSAPP**.

[Open Simulation](https://cqz623.github.io/avery-climate-memory/) · [Methodology](https://cqz623.github.io/avery-climate-memory/methodology.html) · [Research Findings](https://cqz623.github.io/avery-climate-memory/findings.html)

The platform investigates how climate exposure, annual and seasonal solar transfer, and response assumptions affect a simplified modeled moisture-memory index on Avery Hall. It connects supplied spatial environmental calculations with daily simulation, future-climate comparisons, sensitivity and uncertainty analysis, and computational monitoring recommendations. The index is dimensionless and physically uncalibrated.

V9.3 is the final planned computational consolidation and publication candidate. Completion remains subject to final review and deployment verification. No final GitHub release is published automatically, and the public website remains the last approved deployment until review and deployment are complete.

## Website structure

The existing simulator remains the direct entry page; no landing page is required.

| Section | Purpose | Direct chapters / resources |
|---|---|---|
| [Simulation](https://cqz623.github.io/avery-climate-memory/) | Explore the existing building model, daily playback, selected-face histories and completed analysis capabilities. | Original geometry, camera controls, face picking, layer toggles and monitoring sites. |
| [Methodology](https://cqz623.github.io/avery-climate-memory/methodology.html) | Read all thirteen scientific-method chapters. | [Geometry](https://cqz623.github.io/avery-climate-memory/methodology.html#geometry), [climate-memory recurrence](https://cqz623.github.io/avery-climate-memory/methodology.html#climate-memory), [normalization](https://cqz623.github.io/avery-climate-memory/methodology.html#normalization), [monitoring](https://cqz623.github.io/avery-climate-memory/methodology.html#monitoring), [limitations](https://cqz623.github.io/avery-climate-memory/methodology.html#limitations). |
| [Research Findings](https://cqz623.github.io/avery-climate-memory/findings.html) | Review completed E1–E6 experiments, quantitative results and original publication figures. | [E1](https://cqz623.github.io/avery-climate-memory/findings.html#E1), [E2](https://cqz623.github.io/avery-climate-memory/findings.html#E2), [E3](https://cqz623.github.io/avery-climate-memory/findings.html#E3), [E4](https://cqz623.github.io/avery-climate-memory/findings.html#E4), [E5](https://cqz623.github.io/avery-climate-memory/findings.html#E5), [E6](https://cqz623.github.io/avery-climate-memory/findings.html#E6), [downloads](https://cqz623.github.io/avery-climate-memory/findings.html#downloads). |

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

## Selected completed computational findings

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

The preserved [V9.2 instructions](research/reproduction.txt) describe optional scientific batch execution, table exports, figure generation and map capture. They identify the executed Node/Python/plotting/browser-helper versions. Those tools are needed only to reproduce prior research outputs, not to use the published platform. V9.3 introduces no additional experiment.

To reproduce the current V9.3 presentation, optionally run `node tools/publication/build.cjs` from a checkout containing the pinned Git commit `b2e123fb7c304b10b96fc7951e32d4ca862b93a4`. The builder reads the preserved archives, resource catalog and existing verified results; it writes only the three presentation pages plus `publication/overview.json` and `publication/configurations.json`. It does not rerun the scientific experiments. Run historical V9.1/V9.2 generators in an isolated snapshot checkout or extracted archival package so they do not overwrite the V9.3 presentation; the preservation tests use isolated copies for this reason.

## Scientific and publication limits

The index is dimensionless, physically uncalibrated and based on a simplified wetting/drying response. It is not absolute masonry moisture content, a validated deterioration probability, measured building vulnerability or independently verified physical prediction. Daily resolution, fixed spatial transfers, climate-data scale, reference choices, parameter assumptions and initialization all limit interpretation. No field measurements, physical calibration or independent physical validation were performed in this platform.

Computational monitoring strategies are research recommendations rather than field-verified installation plans. Physical observation or calibration may be considered only as separate potential research extensions; corresponding modules, virtual sensing, synthetic-observation experiments and parameter inversion are not implemented.

Historical validation evidence is preserved. Some records and archived packages retain local environment/browser-cache paths used during their original execution; the [audit](publication/privacy-and-licensing-audit.json) identifies their scope without reproducing private path strings in the new presentation. New primary publication pages and documentation are screened separately. No credentials are intentionally published, and pattern screening is not a proof that every possible secret has been excluded.

No new open-source license, data-redistribution permission or institutional endorsement is asserted. Existing third-party/source notices and metadata remain unchanged. No release or GitHub Pages setting is changed automatically. See the final candidate's readiness report for the tested scope, environmental browser limitations and remaining review/deployment conditions.
