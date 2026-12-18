# V10.3.1 developer validation

The committed website is static. It needs no new backend, key, font service or build. The optional existing publication generator is `node tools/publication/build.cjs`.

Run scientific/source checks from the repository root:

```sh
node tools/v1031/audit-domains.cjs
node tools/v1031/audit-preservation.cjs
```

Actual browser checks use installed Google Chrome, Python 3 and the existing development-only `playwright`/`pngjs` modules. They are not website dependencies. Set `NODE_PATH` to their installation (the development checkout uses the sibling `test-tools/node_modules`). `PLAYWRIGHT_REAL_MODULE`, `PNG_MODULE`, `CHROME_PATH` and `BASE_URL` can override defaults. Preserve baseline Git object `ccbe02fbe4b9591488b12265e43d18cc3bea8add`.

```sh
python3 tools/v1031/serve.py --port 8791
# In another terminal:
NODE_PATH=../test-tools/node_modules node tests/v1031-native.cjs after
NODE_PATH=../test-tools/node_modules node tests/v1031-details.cjs
NODE_PATH=../test-tools/node_modules node tests/v1031-integration.cjs
NODE_PATH=../test-tools/node_modules node tests/v1031-temporal-layout.cjs
NODE_PATH=../test-tools/node_modules node tests/v1031-recordings.cjs
node tools/v1031/review-rasters.cjs
```

The static server intentionally uses `/avery-climate-memory/` to exercise repository-subpath loading. For local reruns, use `V1031_OUTPUT=validation/v10.3.1/local-after` to avoid replacing reviewed release evidence. The main harness supports `V1031_GROUPS` and `V1031_VIEWPORTS` for targeted diagnostics; default after-mode includes the preserved scientific/functional checks and new layout targets. Before-mode overlays immutable baseline assets without modifying working files.

The source audit final pins record explicitly reviewed runtime bytes. They are not automatically approved during an ordinary check. Once all evidence writers stop, `finalize-evidence.cjs` normalizes only new diagnostic paths and scans report links; `verify-evidence.cjs` verifies final sources, screenshots, video and actual raster-mask hashes. These optional tools do not regenerate scientific datasets or archived figures.
