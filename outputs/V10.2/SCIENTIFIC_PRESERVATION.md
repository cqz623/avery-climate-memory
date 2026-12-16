# V10.2 scientific preservation

The baseline is actual merged main `a47bd0fb72cf98d0dae996b74c38b7e42341472d`, containing PR17. The prerequisite, all 3,405 tracked files and 30 deployed assets were checked before implementation. The complete existing V10.1 suite passed before development without retries. The frozen file inventory totals1,178,181,664 bytes.

## Source and archive boundary

The original spatial JSON,29,468 original face IDs, face areas, supplied centers, triangle ownership and registration are unchanged. All six climate datasets, WDR/SR fields, moisture recurrence, warm-up, normalization, thresholds, scientific coefficients and original tolerances remain. The original 240-configuration artifacts and every V10.1 annual chunk remain read-only. Original classification, connected regions, eligibility, six reference candidates, coordinates, purposes, field-verification status and monitoring-plan exports remain.

The four intentional existing-file changes are the additive `index.html` adapter/assets, optional publication-builder integration, README workflow documentation and one preservation-test adapter-removal loop. Every other baseline file must remain byte-identical. All six merged-main inline scripts recover by removing only the exact V10.2 addon. All six original scientific inline scripts recover with the appropriate three-versus-two additive-adapter removal. No original inline function body is rewritten.

`tools/v102/audit-preservation.cjs` compares actual Git blobs/modes, the before-run freeze and current SHA-256. It checks old data/output/validation trees, old scripts and tests, scientific tolerances, exported-plan function bytes and original candidate/region entities. The final audit is [preservation.json](../../validation/v10.2/preservation.json); its `finalized` flag distinguishes the provisional development review from the final frozen audit.

```sh
V102_AUDIT_FINAL=1 node tools/v102/audit-preservation.cjs
```

## Additional supporting calculations

There are exactly16 new supporting original-engine invocations: eight already documented nonbaseline α–β cells at each of 2026/2046 for ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1 / θ0.40. V10.1 supplies the baseline cells. Their full-face outputs were missing from the retained archive, although all-cell summaries, representative locations, extrema, one-factor derivatives and membership masks existed. Supporting files are separate in `outputs/V10.2/supporting`.

All 67 scientific reproduction checks have maximum discrepancy0. These include exact retained annual/pooled arrays, rankings, parameter extrema, one-factor differences, membership boundaries, building means and representative locations. The original worker and original source data were not adjusted to force agreement. No unrelated 240-case rerun or optional annual multi-model/scenario campaign was introduced. The five other cases cover 105 annual slots, with ten endpoints retained and 95 intermediate-year arrays missing; none of those optional configurations were replayed.

Annual persistence/ranks remain lossless Float64. Integer wet days are retained or recovered exactly from the authoritative annual persistence ratio with source parity checks. Compression is reversible gzip with hashes at both layers; raw fallback bytes are identical. All frame indices remain original face IDs, and original areas drive every reported mean, overlap and area percentage.

## Scientific versus presentation quantities

Response maps are individual actual annual or pooled persistence results. Differences are explicit comparison minus reference in percentage points. Ranges are max minus min over named actual configurations. Direction and membership are categorical evidence, with no numeric category-average uncertainty score. Annual ranks use the unchanged original area-weighted tie and zero-response policy.

Summary metadata is the actual intersection of its source configurations: a three-model result has no fictitious single-model identity. Internal legacy renderer fields are explicitly separated from scientific metadata. Nominal display remaps preserve original direction codes, monitoring categories and region IDs; their labels and selected values identify the scientific source.

The original classifier is not rerun at every year or threshold. Top10/20/30 preview arrays use the existing exact procedure. Monitoring stages explain original support, instability, classification, regions and candidate proposal. All six candidates appear together; no unrecorded optimization history, relocation or automated replacement is inferred. Manual custom plans remain distinct and do not mutate the archived plan.

Actual annual2036 remains a366-day response outside both pools. Its pooled comparator and related overlap statistics are null. Alternative θ and α–β experiments remain representative-year evidence. Every climate case retains its own2021–2031 normalization. A finite scenario realization does not isolate emissions forcing; an individual year does not establish a long-term trend.

## Rendering and detailed evidence

The new camera fit and default three-quarter elevation are Explore presentation changes only. Original geometry and proportions are untouched. One existing WebGL canvas is reused; no per-frame scene reconstruction occurs. Analytical faces remain unlit, all comparable domains stay fixed, and zero/no-modeled-mechanism/non-analyzed/missing evidence retain distinct meanings. A short numerical color transition is explicitly visual-only, not another computed frame.

Advanced retains original materials, controls, scientific modes, daily playback and fitter. All 27 original scientific maps must reproduce byte-for-byte in their archived contract. No original scientific PNG/SVG is overwritten with the new presentation. Existing selected-face daily history, Float32 ambiguity guards, temporal brush, mechanistic diagnostics and fieldwork exports remain available with their original scope.

## Grasshopper numerical authority

The unchanged reference is ACCESS-CM2 / SSP5-8.5 /2046-10-03 / Seasonal V2.1 / α0.15 β0.20 θ0.40. Existing values remain weighted daily mean0.27618768755676704, face mean0.2583598808967082, minimum0, maximum0.46640557050704956, face23308=0.3440472483634949, face3359=0.3449285924434662, faces21876/28342=0, and imported fixed monitoring-priority weighted mean37.51179757032604. Maximum residual against supplied six-decimal references is4.2967396041149186e−7, inside the unchanged5e−7 precision tolerance. These are precision comparisons, not physical validation or calibration.

Final suite counts, actual-pixel checks and unavailable browser environments are recorded in [VALIDATION.txt](VALIDATION.txt). Independent code review findings and their resolutions are in [review.json](../../validation/v10.2/review.json).
