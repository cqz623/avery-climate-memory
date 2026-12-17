# V10.3 scientific preservation

V10.3 changes scientific display colors, typography and interface materials. It preserves the computational research. The protected baseline is merged PR #23, commit `d49c139d61aba6e660a94a9035d3d10a8b92a08c` (V10.2.5). No new simulation campaign or annual array generation was run for this review. The read-only preservation checks do not generate research artifacts; native interaction tests separately exercise the existing monitoring-plan download controls.

## Evidence and boundaries

- `tools/v103/audit-preservation.cjs` compares all **5,615** baseline tracked files and Git modes. Original `outputs/` (360 files), `validation/` (4,775), `data/` (15), `research/` (215), `methodology/` (15) and old `tests/` (88) remain exact. New evidence lives separately under V10.3.
- Whole original page contents remain exact after removing only the three precisely defined visual asset/edition injections and replacing the reviewed embedded bridge copies with their original copies. The three embedded `geomData`, `climateData` and `workerCode` blocks are byte-exact.
- The original scientific planner/resolver, archived spatial resolver, original-area statistics, discrete playback engine, data loaders, selected-face scientific evidence, chart data/geometry/axes/callbacks, and JSON/CSV export construction remain exact at explicit source boundaries.
- Display adapters clone map configuration and categorical legend colors. They retain vector, source-vector, zero-mask and statistics values. All scientific subtraction orders, min/max values, units, original clipping conditions, reference scopes and categorical remaps remain unchanged. The archived signed legend wording replaces obsolete blue/red color names with teal/cyan and pink/magenta; its arithmetic tolerance and physical-interpretation qualification remain exact. The selected daily-history accessible description changes only “Blue curve” to “Cyan curve” to match its new response styling; the complete original temporal module is exact after normalizing that one color word. The unrelated applied-forcing blue/red/gold/green series and their explicit legend remain unchanged.
- The original Three.js sizing, DPR, camera, view-offset, picking and registration code remains unchanged. The appended Explore-background adapter and neutral context materials restore original Advanced materials on exit; they change presentation only.

`validation/v10.3/review.json` records every baseline blob, the explicit allowlist, protected source checks and final reviewed-source hashes. Its `finalized` field distinguishes a provisional audit from the final reviewed freeze.

## Actual archived data comparisons

`node tools/v103/audit-domains.cjs` reads authoritative existing arrays through their original loaders, evaluates the baseline and current pure resolvers, and applies the same explicit display palette adapter as the current UI. It does not execute a simulation worker.

| Check | Result |
| --- | --- |
| Existing scientific maps compared | 402 |
| Exact original-face value comparisons | 11,846,136 |
| Complete protected playback frames | 64 |
| Exact protected playback face values | 1,885,952 |
| Original faces per frame | 29,468 |
| Supported signed map configurations | 129; all retain their original symmetric domains |
| Source, frame, category, region and candidate objects | Unchanged after display adaptation |

The 64 protected frames covers annual (21), model (3), scenario (2), wetting (3), drying (3), time (21), threshold (3), monitoring (5) and classification sensitivity (3). Extended cases include all primary response/rank/change/pooled views, every supported comparison type, the archived 39-event descriptors, and 55 archived spatial combinations. The original enhanced 0–50% domain and exact clipped-area percentage remain unchanged. Archived signed domains retain ±5/±10 pp; primary differences retain ±100 pp. The nonnegative archived paired-scenario span keeps 0–5pp and uses the magnitude palette, while signed scenario differences retain their signed domain and subtraction order.

All signed configurations produce white at numerical zero without changing their domain. Categorical maps retain exact codes, source remaps and assignments; below-in-both, enters, leaves and upper-in-both retain four distinct display mappings. Numeric clipping is independent of the redesigned colors. The original zero-mask eligibility is preserved; this release does not create a mask for a view that previously had none.

## Spatial and decision identity

The spatial JSON remains byte-exact: original face IDs 0–29,467, 29,468 original face areas, original WDR/solar/transfer/priority records, seven imported monitoring sites and all original geometry/registration. Six climate datasets remain embedded unchanged.

Connected regions remain **1,136**, with **626** eligible. The six computational candidates retain original face anchors `[14474,14907,23094,14936,22904,20119]`, original coordinates, order and 2/2/1/1 purpose quotas. Category IDs 0–6 and every original classification rule remain unchanged. Connected-region presentation retains the original eligible/ineligible logic and nominal region tint variation; it does not imply an ordered region risk scale. Imported six-experiment monitoring priority is unchanged and is distinct from dynamic simulation and the archived computational candidate plan.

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

## Interpretation limits

The modeled response remains dimensionless and physically uncalibrated. It is not measured masonry moisture, confirmed damage or a deterioration probability. Different scenario realizations use the original own-reference normalization. Individual-year comparisons include weather variability and do not isolate forcing or establish a long-term climate trend. Parameter/threshold sensitivity retains its original representative-year scope; 2036 retains its explicit absence of a pooled comparator. The current research ends at computational monitoring-location proposals requiring field verification. No field experiment, installation or calibration is added.
