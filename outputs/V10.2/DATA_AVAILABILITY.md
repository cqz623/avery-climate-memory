# V10.2 data availability

The audit starts at merged V10.1 (`a47bd0fb72cf98d0dae996b74c38b7e42341472d`, PR #17). Archived files remain read-only. Array index remains original face ID 0–29,467; all calculations use the unchanged original 46,502.70309410289 ft² of face area.

| Evidence | Retained state | V10.2 action and scope |
|---|---|---|
| Primary annual persistence, 2026–2046 | All 21 full-face lossless V10.1 annual arrays, with full-precision metrics and integer wet days, in 58 face-oriented chunks | Transpose persistence and wet days into frame-oriented arrays. No scientific replay. ACCESS-CM2, SSP5-8.5, Seasonal V2.1, α0.15, β0.20, θ0.40 only. |
| Six model/scenario pooled cases | All 12 full-face period arrays, ranks and endpoint data in frozen V10.0 compressed raw inputs | Reuse all three models × two scenarios × two periods. Pooled reference is 2026–2035; future is 2037–2046. |
| Nine α–β cells at representative years | All nine experiments were executed. V10.0 retains exact baseline, extrema, signed one-factor contrasts and membership masks. V9.2 retains all-cell building summaries and representative faces, but does **not** retain all-cell full-face responses. | Reproduce only eight nonbaseline primary cells at each of 2026 and 2046 through the unchanged engine: 16 supporting calls. Reuse the baseline V10.1 endpoints. No new parameter combinations. |
| θ0.30/0.40/0.50 at representative years | Exact full-face persistence and membership masks retained for 2026/2046 | Reuse four nonbaseline threshold arrays and alias the two baseline annual endpoints. No replay. Wet days recovered as the original exact integer count from authoritative annual persistence. |
| Annual full-face arrays for other models/scenarios | V9.2 retains building/year summaries, **not** all face/year arrays. Endpoint face arrays survive, but intermediate annual arrays do not. | Full six-case annual coverage would add 105 case/year slots across the five other cases. Ten endpoint arrays (2026/2046) are already retained, leaving 95 missing intermediate-year configurations. No optional replays were performed. Complete pooled model and scenario experiments remain available; no annual spread or scenario-difference sequence is fabricated. |
| Monitoring reference and sensitivity | Exact categories, five-source flags, support counts, original region IDs/eligibility, six reference candidates, and Top10/20/30 actual classifications retained in V10.0/V10.1 | Alias existing loaded arrays and source summaries. No new classifier, region clustering or candidate selection. |
| Full-building daily animation | Original engine can retain full history, with substantial face × day state | Not added. Existing selected-face daily history, threshold evidence and brush remain available. |

There are **57 response descriptors backed by 53 unique response arrays**: 21 annual, 12 pooled, 16 newly reproduced parameter arrays and four retained nonbaseline threshold arrays. Four baseline parameter/threshold descriptors alias existing annual arrays. Derived summary descriptors calculate explicitly identified ranges, signed differences, model directions or membership changes from these exact response arrays, without running the simulation engine.

2036 is a separately simulated 366-day V10.1 bridge year. Its annual frame is valid; its pooled comparator, pooled membership change and annual-versus-pool statistics are explicitly `null`. It is never inserted into either archived ten-year pool.

Annual ranks reuse `tools/v10/statistics.cjs` unchanged. Positive exact ties receive original-total-area midranks; exact zero remains rank zero, and the upper-area boundary is inclusive. Upper20 membership is not a new monitoring plan.

The primary reported pooled means are 22.079894172294946% and 20.992723733280734%, a change of −1.087170439014212 pp. Within-case reference/future upper20 Jaccard spans 98.36813341588324–99.63182448829468%; it is not agreement between all climate models. All research-panel numbers have source files and JSON pointers in `research-panel-sources.json`.

The modeled index is dimensionless and uncalibrated. Fixed own-experiment normalization is preserved. Finite scenario/model-year comparisons do not isolate emissions forcing, establish a climate trend, predict measured masonry moisture or provide deterioration probabilities.
