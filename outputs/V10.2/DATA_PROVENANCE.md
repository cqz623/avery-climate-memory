# V10.2 frame provenance and reproducibility

`tools/v102/build-data.cjs` writes only `outputs/V10.2/`. It imports the original V10 ranking/statistical methods and the unchanged original worker through the existing research adapter. It never rewrites archived source arrays, figures, configurations, classification rules, geometry, climate records or monitoring exports.

Reproduction:

```sh
node tools/v102/build-data.cjs
node --test tests/v102-data.test.cjs tests/v102-research-maps.test.cjs
```

The first complete build executes the sixteen missing full-face parameter responses for primary ACCESS-CM2/SSP5-8.5 Seasonal V2.1 at 2026 and 2046. Existing parameter values are α={0.10,0.15,0.20}, β={0.15,0.20,0.25}, θ=0.40, excluding α0.15/β0.20 already retained by V10.1. Supporting raw responses and sidecars remain in `supporting/`, separately labeled from archived experiments. Subsequent builds reuse their SHA-256-verified caches. `--no-replay` fails rather than inventing a missing parameter vector. `--skeleton` writes only a controller contract; its build status is rejected by the production loader.

`experimental-configurations.json` records every supporting configuration and exact original worker/spatial hashes. `animation-frame-manifest.json` records original face order, Gregorian days, scientific configuration, original source-array references, source fingerprints, columns, compressed/uncompressed hashes and fixed color domains. `scientific-frame-validation.json` records exact parity checks. The original annual warm-up, recurrence, normalization, threshold comparison and coefficient values are unchanged.

Data representation:

- Authoritative persistence and derived ranks are lossless little-endian Float64, with no decimal rounding or Float32 display quantization.
- Annual qualifying days use Uint16. Upper20 membership uses Uint8.
- Each frame has an independently verifiable gzip binary plus a byte-identical uncompressed fallback. SHA-256 checks cover both layers. Modern browsers use native lossless gzip decompression; browsers without it fetch the raw fallback.
- Source V10.1 face chunks are hash-verified before transposition. Their annual vectors are copied unchanged. Threshold and pooled vectors are copied from the sealed V10 raw input.
- No derived vector is called an additional executed scientific configuration. Signed differences preserve comparison minus reference; parameter/model/threshold ranges are max minus min over the explicitly listed source frames. Direction uses the original 1e−9 pp numerical tolerance, not an ecological or physical effect threshold.
- Absolute maps use a fixed 0–100%; ranks use 0–1; signed maps use a fixed symmetric −100 to +100 pp. Numerical range maps use 0–100 pp. No frame-dependent color rescaling is used.

Validation compares all 21 transposed annual arrays with V10.1, all 12 pooled arrays/ranks with V10.0, all ranks with the original algorithm, annual means with archived V9.2 building/year records, and both parameter endpoint matrices with archived exact extrema, one-factor response vectors, all three membership-mask boundaries and all-cell building summaries. Threshold results are checked against their frozen arrays and membership masks. No tolerances are relaxed.

`v102-data.js` resolves paths relative to the manifest so GitHub Pages repository subpaths work. Startup fetches only the manifest. Requested compressed frames are hash-checked, decoded and cached in an eight-entry LRU. In-flight requests deduplicate; only the next two requested frames are preloaded. Per-consumer stale tokens do not abort shared fetches or poison newer requests. `frame(id)` returns the exact requested descriptor identity; a controller must commit only its latest playback token. Existing V10/V10.1 reference/interaction objects are passed through and shared instead of loading the 152 MB uncompressed ensemble in the browser.

Optional annual model/scenario playback is unavailable because the necessary intermediate full-face annual arrays were not retained. Completing all six cases would add 105 case/year slots across the five other climate cases; ten endpoint arrays (2026/2046) are already retained, leaving 95 missing intermediate-year configurations. No optional replays were performed. Existing pooled experiments satisfy the complete mandatory model and scenario sliders.

Independent map integration adds 13 tests against the complete real frame dataset and original area arrays. Every face is checked for annual absolute/rank/change, matching-pool temporal differences/membership, model/scenario comparisons, all parameter/threshold cells and original monitoring maps. The complete 39-step tour is checked for authoritative scientific configurations and reference restoration. Scientific summary metadata is the intersection of its actual sources; the legacy renderer-only adapter configuration is explicitly separated. Original source arrays are hashed before and after mapping.
