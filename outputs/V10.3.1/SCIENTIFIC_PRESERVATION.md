# V10.3.1 scientific and color preservation

V10.3.1 is a layout and interaction-composition iteration of the actual V10.3 implementation. Its protected baseline is merged PR #24, commit `ccbe02fbe4b9591488b12265e43d18cc3bea8add`, whose complete Git tree equals V10.3 development head `23360c8a1e058e473b55bc7b3c9f30e7734e4cd4`. The older deployed V10.2.5 appearance is not substituted as the baseline.

Unlike V10.3, this release permits **no scientific palette changes**. Interface composition and on-screen pixel positions may change intentionally; each original face's scientific value, domain, mask and data-to-color assignment must remain exact.

## Static preservation boundary

`tools/v1031/audit-preservation.cjs` compares every one of the **5,935** V10.3 baseline tracked files and Git modes. All original data, research outputs, past validation evidence, old tests, archived figures, source spatial JSON, climate records and scientific display registry remain exact. The final report explicitly enumerates the few allowed layout/presentation paths and independently pins their reviewed source hashes. The `finalized` flag distinguishes provisional development checks from the final reviewed freeze.

The embedded `geomData`, `climateData` and `workerCode` blocks are compared byte-for-byte. All29,468 face IDs0–29,467, original areas, registration transforms, wind-driven rain/solar data and imported priority values remain unchanged. The original seven imported sites and six computational candidate anchors `[14474,14907,23094,14936,22904,20119]` retain positions and IDs. Original regions remain1,136, with626 eligible and the same2/2/1/1 monitoring-purpose quota. The six embedded climate datasets retain their original own-experiment normalization.

The original playback engine is protected separately from its DOM controls. Original loaders, frame cache, calculation planner/resolver, original-area statistics, selected-face recurrence/history, monitoring classification and selection, renderer/DPR/camera, exports, chart data/geometry and original help catalog are protected at whole-file or explicit function boundaries. Only placement, display labels, control grouping and accessible explanation presentation may change. Full-page scientific content and source figures are not rebuilt or recolored. Live and archived legends may show conventional short unit labels (% / rank / cases) for four exact known long labels; raw units remain unchanged in configuration, the title attribute and a full Units paragraph in the expandable scope. Unknown unit strings remain unchanged. Structural-zero and enhanced-clipping qualifications move into that same accessible scope without changing their conditions, values or wording.

## Exact numerical and mapping comparison

`node tools/v1031/audit-domains.cjs` opens existing authoritative archives using their original loaders. It independently loads V10.3 source modules from the baseline Git commit, then compares the baseline and current sequence planners and display adapters over the same original arrays. It executes no simulation worker, annual array builder or new scientific experiment.

| Check | Final comparison scope |
| --- | --- |
| Scientific maps | 402 |
| Original faces per map | 29,468 |
| Exact original-face values | 11,846,136 |
| Protected complete playback frames | 64 |
| Exact protected playback face values | 1,885,952 |
| Independent registered-color probes on actual values | 1,608 |
| Supported signed configurations | 129, retaining their original domains |
| Palette registry | Entire source byte-exact |
| Complete adapted map configuration and legend | Exact; no color/display exclusions |

The64 complete frames cover annual21, model3, scenario2, wetting3, drying3, Time21, threshold3, monitoring5 and classification-sensitivity3. Extended cases cover response/rank/change and pooled displays, all supported experimental comparisons, all39 archived event descriptors and55 archived spatial combinations.

The comparison retains every field, including palette stops, nominal category colors, legend entries and scientific notes, min/max, units, clipping, structural-zero mask, selected-source vectors, statistics and original-area classifications. The V10.3 audit's palette-field exclusions are deliberately removed. Actual face0/3359/23308/29467 color assignments are independently evaluated in each map. Whole-vector/config/mask equality together with byte-exact mapper source establishes unchanged assignments across all faces; the1,608 explicit color probes are not misreported as exhaustive native raster samples.

The fixed enhanced0–50% option, ±100/±10/±5pp signed domains, original valid-zero and no-modeled-wetting distinctions, missing evidence rules and exact signed white zero remain unchanged. Monitoring category IDs0–6, original classifications, connected-region logic, reference candidates and imported fixed six-experiment priority scores are preserved. No map values are rescaled to improve the composition.

## Grasshopper reference precision

The preserved archived reference is ACCESS-CM2 / SSP5-8.5 / 2046-10-03 / Seasonal V2.1 / α0.15 / β0.20 / θ0.40. These are existing authoritative archived outputs, rechecked against supplied six-decimal targets, **not a new simulation run**.

| Quantity | Preserved value | Supplied target |
| --- | --- | --- |
| Area-weighted daily mean | 0.27618768755676704 | 0.276188 |
| Face-average daily mean | 0.2583598808967082 | 0.258360 |
| Minimum | 0 | 0 |
| Maximum | 0.46640557050704956 | 0.466406 |
| Face 23308 | 0.3440472483634949 | 0.344047 |
| Face 3359 | 0.3449285924434662 | 0.344929 |
| Face 21876 | 0 | 0 |
| Face 28342 | 0 | 0 |
| Imported priority area-weighted mean | 37.51179757032604 | 37.511798 |

The maximum residual is **4.2967396041149186×10⁻⁷**, within the unchanged **5×10⁻⁷** precision tolerance. The imported priority mean was also independently recalculated directly from the unchanged original face areas and priority record. No scientific formula was altered to force agreement.

## Final runtime checks

The finalized static audit reports **5,602 byte/mode-identical original files**, 13 precisely allowed presentation changes, 16 reviewed source/build digests and 25 protected source checks. All original data, archive and test files remain unchanged. Scientific calculations remain protected by the exact source checks described above. The retained scientific corpus is separate from the new V10.3 reports and media.

The final native run confirms all 64 complete playback frames against original face-indexed expectations, with 0px loading, dock, committed-chart and numeric-column displacement. The independent image review confirms all 10 viewport/DPR architecture masks remain the same size or larger, using the same near-black predicate on retained before/after PNGs.

A fresh existing selected-face interaction also loaded the actual 365-day 2046 curve for face 3359. The displayed 2046-10-03 value 0.3449286 has a −4×10⁻⁷ residual against 0.344929, within the unchanged 5×10⁻⁷ tolerance. This is a fresh selected-face history check through the existing worker, not a new full-building Grasshopper reproduction or research campaign. The actual curve/endpoint/forcing screenshots and their exact source hashes are in `validation/v10.3/details/results.json`.

## Interpretation and validation limits

The moisture indicator remains dimensionless and physically uncalibrated. It is not measured masonry moisture, independently verified deterioration or a damage probability. Scenario/year comparisons retain weather-variability and own-reference-normalization qualifications. Time2036 retains its explicit absence of a corresponding pooled comparator. Computational monitoring locations still require field verification; no field results or calibration are added.

The static and map-domain audits above are read-only source/archive checks. They are not a claim of a new full Grasshopper simulation. Native playback, selected-face history and actual-pixel evidence are separately identified in the final validation report. Any original single-face history calculation exercised through existing UI controls remains distinct from a new research campaign or array regeneration.
